// Builds the traceability matrix: Jira ticket → test case → last result. Run after the tests: npm run matrix
//   Reads  features/**/*.feature             every test case, including @manual and @todo ones
//          cucumber-report/report.json       the results of the last run
//          traceability-report/history.json  the last known result of each test case (kept between runs)
//   Writes traceability-report/index.html, matrix.csv and history.json
// JIRA_BASE_URL (e.g. https://yourcompany.atlassian.net) turns ticket keys into links.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { JIRA_KEY, readScenarios } from './lib/features.mjs';

const RESULTS = 'cucumber-report/report.json';
const OUT = 'traceability-report';
const HISTORY = `${OUT}/history.json`;
const TYPE_TAGS = ['@smoke', '@sanity', '@regression'];
const jiraBaseUrl = (process.env.JIRA_BASE_URL ?? '').replace(/\/+$/, '');

/** The result of each test case in the last run: { '@TC-AUTH-001': 'Passed' | 'Failed' | 'Skipped' }. */
function readRun() {
  const run = {};
  if (!existsSync(RESULTS)) return { run, ranAt: undefined };
  for (const feature of JSON.parse(readFileSync(RESULTS, 'utf8'))) {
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
  return { run, ranAt: statSync(RESULTS).mtime.toISOString() };
}

const history = existsSync(HISTORY) ? JSON.parse(readFileSync(HISTORY, 'utf8')) : {};
const { run, ranAt } = readRun();
for (const [id, result] of Object.entries(run)) {
  if (result !== 'Skipped') history[id] = { result, ranAt };
}

const rows = readScenarios().map((scenario) => {
  const id = scenario.ownTags.find((tag) => tag.startsWith('@TC-')) ?? '';
  const automation = scenario.tags.includes('@manual')
    ? 'Manual'
    : scenario.tags.includes('@todo')
      ? 'To automate'
      : 'Automated';
  const last = automation === 'Automated' ? history[id] : undefined;
  return {
    tickets: scenario.tags.filter((tag) => JIRA_KEY.test(tag)).map((tag) => tag.slice(1)),
    id: id.slice(1),
    feature: scenario.feature,
    rule: scenario.rule,
    scenario: scenario.name,
    types: scenario.tags.filter((tag) => TYPE_TAGS.includes(tag)).map((tag) => tag.slice(1)),
    automation,
    result: automation === 'Automated' ? (last?.result ?? 'Not run') : '',
    ranAt: last?.ranAt ?? '',
    source: `${scenario.file}:${scenario.line}`,
  };
});
rows.sort((a, b) => (a.tickets[0] ?? '').localeCompare(b.tickets[0] ?? '') || a.id.localeCompare(b.id));

// Summary per ticket. A test case that verifies two tickets counts for both.
const tickets = new Map();
for (const row of rows) {
  for (const ticket of row.tickets.length ? row.tickets : ['(no ticket)']) {
    const sum = tickets.get(ticket) ?? { total: 0, automated: 0, passed: 0, failed: 0, notRun: 0, notAutomated: 0 };
    sum.total += 1;
    if (row.automation === 'Automated') {
      sum.automated += 1;
      if (row.result === 'Passed') sum.passed += 1;
      else if (row.result === 'Failed') sum.failed += 1;
      else sum.notRun += 1;
    } else sum.notAutomated += 1;
    tickets.set(ticket, sum);
  }
}
const coverage = (sum) =>
  sum.failed > 0 ? 'Failing' : sum.automated > 0 && sum.passed === sum.automated && sum.notAutomated === 0 ? 'Passed' : 'Incomplete';

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const day = (iso) => (iso ? iso.slice(0, 16).replace('T', ' ') + ' UTC' : '');
const ticketLink = (key) =>
  jiraBaseUrl && JIRA_KEY.test(`@${key}`) ? `<a href="${esc(jiraBaseUrl)}/browse/${esc(key)}">${esc(key)}</a>` : esc(key);
const badge = (text) => `<span class="badge ${esc(text.toLowerCase().replace(/[^a-z]+/g, '-'))}">${esc(text)}</span>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Traceability matrix</title>
<style>
  body { font: 14px/1.45 system-ui, sans-serif; margin: 2rem; color: #1b1f24; background: #fff; }
  h1 { font-size: 1.5rem; margin: 0 0 .25rem; } h2 { font-size: 1.1rem; margin: 2rem 0 .5rem; }
  p.meta { color: #57606a; margin: 0 0 1rem; }
  .scroll { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; }
  th, td { text-align: left; padding: .4rem .6rem; border-bottom: 1px solid #d8dee4; vertical-align: top; }
  th { background: #f6f8fa; white-space: nowrap; } td.num, th.num { text-align: right; }
  td.nowrap { white-space: nowrap; } td.src { color: #57606a; font-size: 12px; }
  .badge { display: inline-block; padding: 0 .5rem; border-radius: 1rem; border: 1px solid; font-weight: 600; white-space: nowrap; }
  .passed { color: #116329; border-color: #116329; background: #dafbe1; }
  .failed, .failing { color: #a40e26; border-color: #a40e26; background: #ffebe9; }
  .not-run, .incomplete, .manual, .to-automate { color: #7d4e00; border-color: #7d4e00; background: #fff8c5; }
  .automated { color: #0550ae; border-color: #0550ae; background: #ddf4ff; }
</style>
</head>
<body>
<h1>Traceability matrix</h1>
<p class="meta">${rows.length} test case(s) across ${tickets.size} Jira ticket(s). Generated ${esc(day(new Date().toISOString()))}${
  ranAt ? `; last run read: ${esc(day(ranAt))}` : '; no run results found'
}. Each result is the last known result of that test case.</p>

<h2>Summary by Jira ticket</h2>
<div class="scroll"><table>
<thead><tr><th>Jira ticket</th><th>Status</th><th class="num">Test cases</th><th class="num">Automated</th><th class="num">Passed</th><th class="num">Failed</th><th class="num">Not run</th><th class="num">Manual / to automate</th></tr></thead>
<tbody>
${[...tickets]
  .map(
    ([key, sum]) =>
      `<tr><td class="nowrap">${ticketLink(key)}</td><td>${badge(coverage(sum))}</td><td class="num">${sum.total}</td><td class="num">${sum.automated}</td><td class="num">${sum.passed}</td><td class="num">${sum.failed}</td><td class="num">${sum.notRun}</td><td class="num">${sum.notAutomated}</td></tr>`,
  )
  .join('\n')}
</tbody></table></div>

<h2>Test cases</h2>
<div class="scroll"><table>
<thead><tr><th>Jira ticket</th><th>Test case</th><th>Feature</th><th>Scenario</th><th>Type</th><th>Automation</th><th>Last result</th><th>Last run</th><th>Source</th></tr></thead>
<tbody>
${rows
  .map(
    (row) =>
      `<tr><td class="nowrap">${row.tickets.map(ticketLink).join(', ')}</td><td class="nowrap">${esc(row.id)}</td><td>${esc(row.feature)}</td><td>${esc(row.scenario)}</td><td>${esc(row.types.join(', '))}</td><td>${badge(row.automation)}</td><td>${row.automation === 'Automated' ? badge(row.result) : '—'}</td><td class="nowrap">${esc(day(row.ranAt))}</td><td class="src">${esc(row.source)}</td></tr>`,
  )
  .join('\n')}
</tbody></table></div>
</body>
</html>
`;

const cell = (text) => `"${String(text).replace(/"/g, '""')}"`;
const csv = [
  ['Jira ticket', 'Test case', 'Feature', 'Rule', 'Scenario', 'Type', 'Automation', 'Last result', 'Last run', 'Source'],
  ...rows.map((row) => [
    row.tickets.join(' '),
    row.id,
    row.feature,
    row.rule,
    row.scenario,
    row.types.join(' '),
    row.automation,
    row.automation === 'Automated' ? row.result : '',
    row.ranAt,
    row.source,
  ]),
]
  .map((line) => line.map(cell).join(','))
  .join('\n');

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/index.html`, html);
writeFileSync(`${OUT}/matrix.csv`, `${csv}\n`);
writeFileSync(HISTORY, `${JSON.stringify(history, null, 2)}\n`);
console.log(`✓ Traceability matrix: ${OUT}/index.html and matrix.csv (${rows.length} test cases, ${tickets.size} tickets).`);
