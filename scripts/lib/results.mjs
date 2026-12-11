// Reads the Cucumber JSON report of the last run. Used by the traceability matrix and the evidence site.
import { existsSync, readFileSync, statSync } from 'node:fs';

export const RESULTS = 'cucumber-report/report.json';

/**
 * The result of each test case in the last run, by test case ID tag.
 * @returns {{run: Record<string, 'Passed' | 'Failed' | 'Skipped'>, ranAt: string | undefined}}
 */
export function readRun(file = RESULTS) {
  const run = {};
  if (!existsSync(file)) return { run, ranAt: undefined };
  for (const feature of JSON.parse(readFileSync(file, 'utf8'))) {
    for (const element of feature.elements ?? []) {
      const id = (element.tags ?? []).map((tag) => tag.name).find((name) => name.startsWith('@TC-'));
      if (!id) continue;
      const statuses = (element.steps ?? []).map((step) => step.result?.status);
      const failed = statuses.some((status) => status && status !== 'passed' && status !== 'skipped');
      const passed = statuses.length > 0 && statuses.every((status) => status === 'passed');
      // A retried scenario appears once per attempt; the last attempt is the result.
      run[id] = failed ? 'Failed' : passed ? 'Passed' : 'Skipped';
    }
  }
  return { run, ranAt: statSync(file).mtime.toISOString() };
}
