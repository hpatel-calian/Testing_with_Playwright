// Reads every scenario in features/ with the tags it inherits. Used by the test-ID check and the traceability matrix.
import { globSync, readFileSync } from 'node:fs';
import { AstBuilder, GherkinClassicTokenMatcher, Parser } from '@cucumber/gherkin';
import { IdGenerator } from '@cucumber/messages';

/** A test case ID, e.g. @TC-AUTH-001: @TC-<MODULE>-<3 digits>. */
export const TEST_ID = /^@TC-[A-Z][A-Z0-9]*-\d{3}$/;
/** A Jira ticket key, e.g. @PROJ-123. */
export const JIRA_KEY = /^@[A-Z][A-Z0-9]+-\d+$/;
/** Tags for cases kept in the feature files but not run: by hand only, or not automated yet. */
export const NOT_AUTOMATED = ['@manual', '@todo'];

const names = (tags) => tags.map((tag) => tag.name);

/** @returns {{file: string, line: number, feature: string, rule: string, name: string, ownTags: string[], tags: string[]}[]} */
export function readScenarios(pattern = 'features/**/*.feature') {
  const scenarios = [];
  for (const file of globSync(pattern).sort()) {
    const parser = new Parser(new AstBuilder(IdGenerator.uuid()), new GherkinClassicTokenMatcher());
    const { feature } = parser.parse(readFileSync(file, 'utf8'));
    if (!feature) continue;
    const add = (scenario, rule, inherited) =>
      scenarios.push({
        file,
        line: scenario.location.line,
        feature: feature.name,
        rule: rule?.name ?? '',
        name: scenario.name,
        ownTags: names(scenario.tags),
        tags: [...inherited, ...names(scenario.tags)],
      });
    const featureTags = names(feature.tags);
    for (const child of feature.children) {
      if (child.scenario) add(child.scenario, undefined, featureTags);
      for (const ruleChild of child.rule?.children ?? []) {
        if (ruleChild.scenario) add(ruleChild.scenario, child.rule, [...featureTags, ...names(child.rule.tags)]);
      }
    }
  }
  return scenarios;
}
