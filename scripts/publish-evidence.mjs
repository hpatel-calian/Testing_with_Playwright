// Adds the reports of the last run to the evidence site (published on GitHub Pages by the scheduled workflow).
//   SITE_DIR   the site folder, holding earlier runs if there are any (default: site)
//   RUN_ID     folder name for this run, e.g. 2026-12-10-smoke-42 (required)
//   SUITE      smoke | regression | ... (shown in the index)
//   RUN_URL    link to the CI run (optional)
//   KEEP_DAYS  runs older than this are removed (default: 90)
// Site layout: index.html, runs.json, runs/<RUN_ID>/{cucumber,playwright}/, traceability/
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readRun } from './lib/results.mjs';

const site = process.env.SITE_DIR ?? 'site';
const id = process.env.RUN_ID;
const keepDays = Number(process.env.KEEP_DAYS ?? 90);
if (!id || !/^[\w.-]+$/.test(id)) {
  console.error('✗ Set RUN_ID to a folder-safe name, e.g. 2026-12-10-smoke-42.');
  process.exit(1);
}

mkdirSync(`${site}/runs/${id}`, { recursive: true });
for (const [from, to] of [
  ['cucumber-report', `runs/${id}/cucumber`],
  ['playwright-report', `runs/${id}/playwright`],
  ['traceability-report', 'traceability'],
]) {
  if (!existsSync(from)) continue;
  rmSync(`${site}/${to}`, { recursive: true, force: true });
  cpSync(from, `${site}/${to}`, { recursive: true });
}

const results = Object.values(readRun().run);
const count = (result) => results.filter((r) => r === result).length;
const manifestFile = `${site}/runs.json`;
let runs = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : [];
runs = runs.filter((run) => run.id !== id);
runs.unshift({
  id,
  date: new Date().toISOString(),
  suite: process.env.SUITE ?? '',
  passed: count('Passed'),
  failed: count('Failed'),
  skipped: count('Skipped'),
  runUrl: process.env.RUN_URL ?? '',
});

const cutoff = Date.now() - keepDays * 24 * 60 * 60 * 1000;
for (const old of runs.filter((run) => Date.parse(run.date) < cutoff)) {
  rmSync(`${site}/runs/${old.id}`, { recursive: true, force: true });
}
runs = runs.filter((run) => Date.parse(run.date) >= cutoff);

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const link = (run, folder, label) =>
  existsSync(`${site}/runs/${run.id}/${folder}/index.html`) ? `<a href="runs/${esc(run.id)}/${folder}/index.html">${label}</a>` : '';
const status = (run) =>
  run.failed > 0
    ? '<span class="badge failed">Failed</span>'
    : run.passed > 0
      ? '<span class="badge passed">Passed</span>'
      : '<span class="badge none">No results</span>';

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Test evidence</title>
<style>
  body { font: 14px/1.45 system-ui, sans-serif; margin: 2rem; color: #1b1f24; background: #fff; }
  h1 { font-size: 1.5rem; margin: 0 0 .25rem; } h2 { font-size: 1.1rem; margin: 2rem 0 .5rem; }
  p.meta { color: #57606a; margin: 0 0 1rem; }
  .scroll { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; }
  th, td { text-align: left; padding: .4rem .6rem; border-bottom: 1px solid #d8dee4; white-space: nowrap; }
  th { background: #f6f8fa; } td.num, th.num { text-align: right; }
  .badge { display: inline-block; padding: 0 .5rem; border-radius: 1rem; border: 1px solid; font-weight: 600; }
  .passed { color: #116329; border-color: #116329; background: #dafbe1; }
  .failed { color: #a40e26; border-color: #a40e26; background: #ffebe9; }
  .none { color: #7d4e00; border-color: #7d4e00; background: #fff8c5; }
</style>
</head>
<body>
<h1>Test evidence</h1>
<p class="meta">Runs from the last ${keepDays} days. Each run keeps its Gherkin report (a screenshot after every step) and its Playwright report (traces and videos of failures).</p>
<p><a href="traceability/index.html">Traceability matrix</a> (Jira ticket → test case → last result) · <a href="traceability/matrix.csv">CSV</a></p>

<h2>Runs</h2>
<div class="scroll"><table>
<thead><tr><th>Date (UTC)</th><th>Suite</th><th>Result</th><th class="num">Passed</th><th class="num">Failed</th><th class="num">Skipped</th><th>Gherkin report</th><th>Playwright report</th><th>CI run</th></tr></thead>
<tbody>
${runs
  .map(
    (run) =>
      `<tr><td>${esc(run.date.slice(0, 16).replace('T', ' '))}</td><td>${esc(run.suite)}</td><td>${status(run)}</td><td class="num">${run.passed}</td><td class="num">${run.failed}</td><td class="num">${run.skipped}</td><td>${link(run, 'cucumber', 'Steps and screenshots')}</td><td>${link(run, 'playwright', 'Traces')}</td><td>${run.runUrl ? `<a href="${esc(run.runUrl)}">Run</a>` : ''}</td></tr>`,
  )
  .join('\n')}
</tbody></table></div>
</body>
</html>
`;

writeFileSync(manifestFile, `${JSON.stringify(runs, null, 2)}\n`);
writeFileSync(`${site}/index.html`, html);
writeFileSync(`${site}/.nojekyll`, '');
console.log(`✓ Evidence site updated: ${site}/index.html (${runs.length} run(s) kept, this run: ${id}).`);
