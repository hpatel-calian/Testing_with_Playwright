# Testing with Playwright

Test framework (Playwright + TypeScript + [playwright-bdd](https://vitalets.github.io/playwright-bdd/)) for OrangeHRM 5
(public demo: https://opensource-demo.orangehrmlive.com, API under /web/index.php/api/v2/). There is no test
management tool: the Gherkin feature files in `features/` are the test case repository. Every scenario has its own
test case ID tag and is linked to its Jira ticket by a tag.

## Commands

```bash
npm test                                # everything (generates the tests from features/ first)
npm run test:smoke | test:sanity | test:regression
npm run test:e2e | test:integration | test:api
npm run bddgen && npx playwright test --grep @PROJ-123      # scenarios for one Jira ticket
npm run bddgen && npx playwright test --grep @TC-AUTH-001   # one test case
npm run steps                           # list every step definition that already exists
npm run matrix                          # traceability matrix from the last run (traceability-report/)
npm run report                          # Playwright HTML report
npm run verify                          # lint + type check + test case ID check + Jira tag check (must pass)
npm run lint:fix                        # auto-fix lint issues
```

- `bddgen` turns `features/**/*.feature` into Playwright specs in `.features-gen/` (git-ignored, never edit them).
  The npm scripts run it for you; run `npm run bddgen` before calling `npx playwright test` directly.
- Never pass `--reporter` when the run is for evidence: it switches off the Cucumber reports.

Output: `cucumber-report/` (Gherkin steps with a screenshot per step, plus `report.json`) and `playwright-report/`
(traces and videos of failures).

## Using skills (every task, mandatory)

- **A skill exists for the task: use it automatically, without being asked.** Before starting any task, check the
  skills available in the session: project skills in `.claude/skills/`, plus user and plugin skills. Load every
  skill whose description matches the task, and follow it. For anything Playwright (tests, page objects,
  fixtures, config, CI, debugging), that means `playwright-best-practices`, used as rule 9 below describes.
- **No skill fits the task:** using one is optional. Do the task normally.
- **A repetitive task has no skill: ask whether to create one.** A task is repetitive if you've been asked for
  it before, or if it is a fixed multi-step routine. Examples: adding a new OrangeHRM module (page objects,
  fixtures, specs), turning a Jira ticket into tests, or triaging a failed CI run. Ask once whether to turn it into
  a project skill in `.claude/skills/<name>/`, using the `skill-creator` skill if it's available. Create the skill
  only if the user says yes, and don't ask again for the same task after a no.
- The rules in this file win if a skill conflicts with them.

## Rules for every test (mandatory)

1. **Every test case is a Gherkin scenario, linked to Jira by its Rule.** A feature file describes one piece of
   functionality (`features/<type>/<module>/<feature>.feature`). Inside it, all scenarios for a Jira ticket sit under
   one `Rule` tagged with that ticket, and inherit the tag:
   ```gherkin
   Feature: Password reset

     @PROJ-123
     Rule: A user can reset a forgotten password

       @TC-AUTH-010 @smoke @regression
       Scenario: User receives a reset link
         Given I am on the login page
         When I ask to reset a forgotten password
         Then the reset password page is shown

       @TC-AUTH-011 @regression
       Scenario: A weak password is rejected
         ...
   ```
   - **Adding a test case for a ticket:** put it under that ticket's existing Rule, which you can find with
     `grep -rn "@PROJ-123" features/`. Create a new Rule only if the ticket has none yet. Several ticket Rules per
     feature file are normal.
   - **Never put a Jira key on an individual scenario** inside its own ticket's Rule. Exception: a scenario that also
     verifies a second ticket adds that second key on the scenario.
   - **Test case ID:** every scenario carries exactly one `@TC-<MODULE>-<3 digits>` tag (e.g. `@TC-AUTH-001`), unique
     across the repository and never reused or renumbered. Find the next free number with
     `grep -rhoE "@TC-AUTH-[0-9]{3}" features/ | sort | tail -1`.
   - **Manual and not-yet-automated cases** are written as scenarios too, tagged `@manual` (run by hand only) or
     `@todo` (to be automated). They are not generated or run, and their steps need no definitions.
   - `@no-jira` is only for non-test infrastructure (`tests/seed.spec.ts`, `tests/auth.setup.ts`). Never in a feature file.
   - If the ticket key isn't known, ask the user. Never invent a key.
   - **Write steps in business language** (`When I sign in as the admin user`), not clicks and field names. Before
     writing a new step, run `npm run steps` and reuse an existing one.
   - **Check after writing scenarios:** run `npm run check:ids`, then `npm run bddgen && npx playwright test --list
     --grep @PROJ-123` and confirm every automated scenario for that ticket is listed (the total also counts the
     `setup` sign-in step, which always runs first).
2. **Type tags** go on the scenario: `@smoke` (critical path, fast), `@sanity` (focused checks after a change), and
   `@regression` (full suite; nearly every scenario). E2E, integration and API scenarios are selected by folder
   (`features/e2e`, `features/integration`, `features/api`), not by tag.
3. **Locators:** use `getByRole`, `getByLabel`, `getByText` or `getByTestId`. No CSS or XPath unless there's no alternative.
4. **Waiting:** rely on web-first assertions (`await expect(...).toBeVisible()`). Never use `page.waitForTimeout`.
5. **Independence:** each test sets up its own state and must pass alone and in parallel.
6. **Secrets and test data:** never hardcode credentials. Use `env.users` from `config/env.ts`, which reads
   environment variables. Put test data in `test-data/`.
7. **Steps are decorators on page objects.** Step definitions are `@Given`/`@When`/`@Then` decorators (from
   `playwright-bdd/decorators`) on the methods of page objects, components and API clients; each class is bound to
   its fixture with `@Fixture('<fixtureName>')`. There are no raw selectors and no Playwright calls in feature files
   or step text. Anything that imports `test`/`expect` for fixtures or hooks imports it from `fixtures/`.
8. **Signing in:** scenarios start signed in as admin, using the session saved by `tests/auth.setup.ts`. Tag a
   Feature, Rule or Scenario `@signed-out` to start with no session; only the login features go through the login
   form. For API calls, use the `api` fixture (signed in) or `anonymousApi` (no session).

9. **Always use the `playwright-best-practices` skill, for every task.** This applies to any work on tests, page
   objects, components, fixtures, helpers, test data, config or CI: writing, changing, reviewing, debugging or
   planning.
   - Load the skill (`.claude/skills/playwright-best-practices/`) and open its `SKILL.md`.
   - Find the task in SKILL.md's **Activity-Based Reference Guide** or **Quick Decision Tree**. Read **every**
     reference file listed for it before starting.
   - A task that spans several activities reads the files for each. For example, a new E2E test of a form that
     needs a new page object reads the E2E, forms and page-object files.
   - The table below is only a quick reference for common tasks. SKILL.md is the complete list, with topics such as
     network mocking, file upload, iframes, multi-user, mobile, visual, accessibility, security and performance.
     If a task isn't in the table, look it up in SKILL.md.
   - After writing or changing tests, follow SKILL.md's **Test Validation Loop**: run the tests, fix failures from
     the error output and trace, and re-run until they pass. Run critical tests with `--repeat-each` to catch
     flakiness.
   - In your summary, name the reference files you read.

   The rules in this file win if they conflict with the skill.

   | Task | Read |
   |---|---|
   | New E2E scenario | `core/test-suite-structure.md`, `core/locators.md`, `core/assertions-waiting.md` |
   | API / integration scenario | `testing-patterns/api-testing.md` |
   | Project structure, where new code goes | `architecture/pom-vs-fixtures.md`, `architecture/test-architecture.md` |
   | Page object or fixture | `core/page-object-model.md`, `core/fixtures-hooks.md`, `architecture/pom-vs-fixtures.md` |
   | Forms and validation | `testing-patterns/forms-validation.md`, `debugging/error-testing.md` |
   | Mocking API responses, network errors | `advanced/network-advanced.md`, `architecture/when-to-mock.md` |
   | Test data | `core/test-data.md`, `core/fixtures-hooks.md` |
   | Tags, skip/fixme | `core/test-tags.md`, `core/annotations.md` |
   | Sign-in / sessions | `advanced/authentication.md`, `core/projects-dependencies.md` |
   | Failing or flaky test | `debugging/debugging.md`, `debugging/flaky-tests.md` |
   | Config / CI | `core/configuration.md`, `infrastructure-ci-cd/github-actions.md` |
   | Accessibility | `testing-patterns/accessibility.md` |
10. **Checks must pass.** Run `npm run verify` (ESLint with `eslint-plugin-playwright`, TypeScript type check, test
    case ID check, Jira tag check) before saying the work is done. A Claude Code hook (`.claude/settings.json` →
    `scripts/claude-lint-hook.sh`) lints every `.ts` file right after it's edited and reports errors back; fix
    them, never disable a rule or add `eslint-disable` to get past it. CI runs `npm run verify` before the tests.
11. **Structure follows the skill's architecture, always.** Every new file goes in the layer it belongs to, as
    `architecture/pom-vs-fixtures.md` ("Combined Project Structure") describes. Read that file and
    `architecture/test-architecture.md` before adding a new file or folder.

    | Code | Layer | Where and how to name it |
    |---|---|---|
    | Test cases | Feature | `features/e2e/<module>/<feature>.feature`, `features/api/<module>.feature`, `features/integration/<feature>.feature` |
    | Locators, actions and steps for one screen | Page object | `pages/<screen>.page.ts`: `@Fixture('<screen>Page') class <Screen>Page extends BasePage` |
    | Steps every screen shares | Base page | `pages/base.page.ts` (inherited by all page objects) |
    | UI part shared by several screens (menu, table, dialog), with its steps | Component | `pages/components/<part>.component.ts`: `@Fixture('<part>') class <Part>Component` |
    | API calls and steps for one resource | API client | `apis/<resource>.api.ts`: `@Fixture('<resource>Api') class <Resource>Api` |
    | Anything with setup and teardown (API clients, sessions, records) | Fixture | `fixtures/<concern>.fixture.ts`, chained into `fixtures/index.ts` |
    | Hooks that run around every step or scenario | Hook | `steps/ui/<concern>.hooks.ts` (browser scenarios only) |
    | Stateless utility (typed API reads, data builders, formatting) | Helper | `helpers/<topic>.ts` |
    | Test data values | Test data | `test-data/<module>.ts` |

    - **Page objects:** hold locators, actions named for what the user does (`submitClaim()`, not `clickButton()`),
      and the steps for their screen. **Only `Then` step methods assert**; `Given`/`When` methods and plain actions
      don't, except waiting for the screen to load in `goto()`. They make no API calls and manage no resources (those
      belong in a fixture). Don't write locator-only page objects. Split large screens into components.
    - **Shared steps:** a step that applies to every screen goes on `BasePage`; a step for a shared UI part goes on
      its component. Don't repeat the same step text on two classes.
    - **Register every page object** as a fixture in `fixtures/pages.fixture.ts`, under the same name as its
      `@Fixture('…')`, so the generated tests can ask for it.
    - **Fixtures:** one concern per file, small and composable. Never write one fixture that does everything. A new
      concern (e.g. `data.fixture.ts`) extends the previous fixture file in the chain, and `index.ts` exports the
      last `test`.
    - **Helpers:** pure functions with no module-level state. Anything that needs cleanup is a fixture.
    - **Choosing the test type:** check rules and permutations with API tests (fast, no browser). Use E2E for
      critical user journeys and for what only the UI shows. Use integration tests to check that the UI matches the
      API. Don't write an E2E scenario for something an API scenario can check.
    - **OrangeHRM's `.oxd-*` class selectors stay inside page objects and components.** Never in hooks, fixtures
      or helpers.
    - A folder with no files yet keeps a `.gitkeep` so git tracks it. Delete the `.gitkeep` once the folder has a
      real file.

## Project layout

```
config/env.ts                    # URLs, users, environment (env vars or a local .env; see .env.example)
features/e2e/<module>/           # browser journeys, one folder per module (e.g. auth/, pim/, claim/)
features/integration/            # API + UI checked against each other
features/api/                    # REST API scenarios: 'api' project, no browser
pages/base.page.ts               # BasePage: every page object extends it (path, goto(), shared steps)
pages/<screen>.page.ts           # page objects with their steps, one per screen
pages/components/                # <part>.component.ts: UI parts shared by several screens, with their steps
apis/                            # <resource>.api.ts: API clients with their steps
fixtures/api.fixture.ts          # api (signed in) / anonymousApi (no session) clients
fixtures/pages.fixture.ts        # page objects registered as fixtures (extends api.fixture)
fixtures/session.fixture.ts      # @signed-out support (extends pages.fixture)
fixtures/index.ts                # the test/expect everything imports, plus signedOut
steps/ui/evidence.hooks.ts       # screenshot after every step (browser scenarios)
helpers/                         # stateless utilities, e.g. typed read-only API helpers
test-data/                       # test data, kept out of features and page objects
tests/auth.setup.ts              # signs in once and saves the session (@no-jira)
tests/seed.spec.ts               # starting point for the Playwright agents (@no-jira); the only plain spec
specs/                           # test plans written by the planner agent
scripts/                         # check-test-ids.mjs, check-jira-tags.mjs, traceability.mjs, publish-evidence.mjs,
                                 # lib/ (feature and result readers), claude-lint-hook.sh
.github/workflows/playwright.yml # pull requests and pushes: verify + all tests (merge gate)
.github/workflows/evidence.yml   # daily smoke, weekly regression; publishes reports and the matrix to gh-pages
.features-gen/                   # generated by bddgen, git-ignored
eslint.config.mjs                # lint rules (playwright-best-practices, enforced)
```

## Playwright test agents

The agents are in `.claude/agents/`, and the browser connection they use is set up in `.mcp.json`.

- **playwright-test-planner:** explores the app and saves a test plan in `specs/`. Group the plan's scenarios
  under one heading per Jira ticket (e.g. `## PROJ-123 Password reset`).
- **playwright-test-generator:** turns a plan into tests. Write each ticket's scenarios under that ticket's
  `Rule` in a feature file, with steps on page objects, as rules 1 and 7 require, and follow the other rules.
- The agents preload the skill (`skills:` in their frontmatter) and are told to read `CLAUDE.md` first. After
  `npx playwright init-agents` regenerates them, re-add that frontmatter line and the "Project rules" paragraph.
- **playwright-test-healer:** fixes failing tests. Never remove or change a Jira tag, and never weaken an
  assertion just to make a test pass. If the app behaviour is genuinely wrong, report it as a defect.

