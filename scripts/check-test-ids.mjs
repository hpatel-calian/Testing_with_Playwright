// Fails when a scenario has no test case ID, a duplicated one, or no Jira ticket. Run: npm run check:ids
import { JIRA_KEY, TEST_ID, readScenarios } from './lib/features.mjs';

const problems = [];
const seen = new Map();

for (const scenario of readScenarios()) {
  const where = `${scenario.file}:${scenario.line} "${scenario.name}"`;
  const ids = scenario.ownTags.filter((tag) => tag.startsWith('@TC-'));

  if (ids.length !== 1) {
    problems.push(`${where}: needs exactly one test case ID tag on the scenario (found ${ids.length}).`);
  }
  for (const id of ids) {
    if (!TEST_ID.test(id)) problems.push(`${where}: ${id} is not in the form @TC-<MODULE>-<3 digits>, e.g. @TC-AUTH-001.`);
    if (seen.has(id)) problems.push(`${where}: ${id} is already used by ${seen.get(id)}.`);
    else seen.set(id, where);
  }
  if (!scenario.tags.some((tag) => JIRA_KEY.test(tag))) {
    problems.push(`${where}: has no Jira ticket. Put it under a Rule tagged with the ticket, e.g. @PROJ-123.`);
  }
  if (scenario.tags.includes('@no-jira')) {
    problems.push(`${where}: @no-jira is only for infrastructure, never for a test case.`);
  }
}

if (problems.length > 0) {
  console.error(`✗ ${problems.length} problem(s) with test case IDs or Jira tags:\n`);
  console.error(problems.map((problem) => `  ${problem}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${seen.size} test case(s): each has a unique ID and a Jira ticket.`);
