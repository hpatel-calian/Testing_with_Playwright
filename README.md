# Testing with Playwright

Playwright + TypeScript test framework with [playwright-bdd](https://vitalets.github.io/playwright-bdd/): test cases
are Gherkin scenarios (E2E, integration, API; smoke, sanity and regression), each with its own test case ID and tagged
with its Jira ticket. There is no test management tool: the feature files are the test case repository, and a
traceability matrix is generated from them.

**Application under test:** [OrangeHRM](https://opensource-demo.orangehrmlive.com), the open-source HR management system
([source](https://github.com/orangehrm/orangehrm)), using its public demo, version 5.
API: `https://opensource-demo.orangehrmlive.com/web/index.php/api/v2/`, authenticated by the session cookie.

## Running tests

```bash
npm test                    # everything (generates the tests from features/ first)
npm run test:smoke          # @smoke: critical path, fast (run on every deploy)
npm run test:sanity         # @sanity: focused checks after a change
npm run test:regression     # @regression: the full regression suite
npm run test:e2e            # features/e2e only (browser)
npm run test:integration    # features/integration only (API + UI together)
npm run test:api            # features/api only (no browser)
npm run bddgen && npx playwright test --grep @PROJ-123      # only the scenarios for one Jira ticket
npm run bddgen && npx playwright test --grep @TC-AUTH-001   # one test case
npm run test:ui             # interactive mode
npm run steps               # list every Gherkin step that already exists
npm run matrix              # build the traceability matrix from the last run
npm run report              # open the last Playwright HTML report
npm run verify              # lint + type check + test case ID check + Jira tag check (CI runs this first)
npm run lint:fix            # auto-fix lint issues
```

`bddgen` turns the feature files into Playwright tests in `.features-gen/` (git-ignored). The npm scripts run it for
you; run `npm run bddgen` yourself before calling `npx playwright test` directly.

**Reports:** every run writes `cucumber-report/index.html` (each scenario's Gherkin steps with a screenshot after
every step) and `playwright-report/` (traces and videos of failures). Don't pass `--reporter` on a run you need
evidence from: it switches the Cucumber report off.

## Framework layout

The structure follows the `playwright-best-practices` skill's architecture (`architecture/pom-vs-fixtures.md`):
page objects for UI interaction, small fixtures for anything with setup and teardown, and helpers for stateless
utilities. `CLAUDE.md` rule 11 says which layer and file name each kind of code gets.

```
config/env.ts          # URLs, admin user, environment name (env vars or a local .env)
.env.example           # copy to .env (git-ignored) to override settings locally
features/e2e/          # browser journeys as Gherkin, one folder per module
features/integration/  # UI and API checked against each other (empty)
features/api/          # REST API scenarios (run in the `api` project, no browser; empty)
pages/base.page.ts     # BasePage: every page object extends it; steps here are shared by every screen
pages/<screen>.page.ts # page objects: locators, actions and the Gherkin steps for one screen
pages/components/      # <part>.component.ts: UI parts shared by several screens, with their steps
fixtures/              # api.fixture.ts → pages.fixture.ts → session.fixture.ts → index.ts
steps/ui/              # hooks, e.g. the screenshot after every step
helpers/               # stateless utilities, e.g. typed read-only API helpers (empty)
test-data/             # test data kept out of features and page objects
tests/auth.setup.ts    # signs in once and saves the session; everything else reuses it (@no-jira)
tests/seed.spec.ts     # starting point for the Playwright agents (@no-jira)
scripts/               # test case ID check, Jira tag check, traceability matrix, Claude lint hook
eslint.config.mjs      # lint rules (eslint-plugin-playwright)
```

**Sign-in:** the `setup` project signs in as admin once, through the login form, and saves the session to
`playwright/.auth/admin.json` (git-ignored). Browser scenarios start already signed in, and the `api` fixture sends
the same session cookie. Tag a Feature, Rule or Scenario `@signed-out` to start with no session, as the login feature
does. Running a single ticket still runs `setup` first, automatically.

**Steps live on page objects.** A step is a decorator on a page object method, so the wording in the feature file
and the code that performs it stay together:

```ts
// pages/login.page.ts
export @Fixture('loginPage') class LoginPage extends BasePage {
  @When('I sign in as the admin user')
  async loginAsAdmin() { await this.login(env.users.admin.username, env.users.admin.password); }

  @Then('the login form is shown')
  async expectShown() { await this.expectUrl(); await expect(this.loginButton).toBeVisible(); }
}
```

Steps on `BasePage` work on every screen; steps on a component (e.g. `When I log out` on the user menu) work wherever
that component appears. Run `npm run steps` before writing a new step, and reuse what exists.

| Test type | How it's selected | Example |
|---|---|---|
| E2E | folder `features/e2e/` | a user journey in the browser, e.g. login, searching a list screen |
| Integration | folder `features/integration/` | the UI shows what the API returns, e.g. a list's record count equals the API total |
| API | project `api` (`features/api/`) | status codes and response shapes, e.g. 401 without a session |
| Smoke / Sanity / Regression | tags `@smoke` / `@sanity` / `@regression` | one scenario can carry several |

**Configuration** (environment variables, defaults in `config/env.ts`): `BASE_URL`, `API_URL`, `TEST_ENV`,
`ADMIN_USERNAME`, `ADMIN_PASSWORD`. Locally, copy `.env.example` to `.env` and fill in what you need. Real environment
variables and CI secrets override `.env`. The defaults are the public demo's credentials (shown on its login page). For a
real installation, set credentials as CI secrets.

**Public demo limitations:** the demo is shared with everyone, and other people change its data constantly (for
example, the admin's display name, employees, and leave). So the tests:
- are **read-only**: they don't create, edit or delete records;
- don't assert values other people can change, such as the admin's display name or a fixed employee. Read
  current data from the API at run time instead;
- re-check counts that can change mid-test.

To test creating employees, leave requests, and so on, [run OrangeHRM locally with
Docker](https://github.com/orangehrm/orangehrm) and set `BASE_URL`.

## Test cases, IDs and Jira tickets

A feature file describes one piece of functionality. **All scenarios for a Jira ticket sit under one `Rule` tagged
with the ticket key**, and inherit it. Each scenario also has its own test case ID, which never changes:

```gherkin
# features/e2e/auth/login.feature
Feature: Login

  @PROJ-306 @signed-out
  Rule: Only valid credentials sign a user in

    @TC-AUTH-002 @smoke @sanity @regression
    Scenario: Valid admin credentials open the dashboard
      Given I am on the login page
      When I sign in as the admin user
      Then the dashboard is shown

    @TC-AUTH-020 @manual
    Scenario: A case that is only checked by hand
      ...
```

- **Test case ID:** `@TC-<MODULE>-<3 digits>`, exactly one per scenario, unique across the repository.
  `npm run check:ids` (part of `npm run verify`) enforces it.
- **Several tickets, one feature:** add another tagged `Rule` to the same file.
- **A scenario that also verifies a second ticket** adds that key on the scenario itself.
- **Manual or not-yet-automated cases** are written as scenarios tagged `@manual` or `@todo`. They are not run, need
  no step definitions, and appear in the traceability matrix as "Manual" or "To automate".
- `@no-jira` is only for `tests/seed.spec.ts` and `tests/auth.setup.ts`, never for a scenario.

Run or list the scenarios for a ticket:

```bash
npm run bddgen
npx playwright test --grep @PROJ-306          # run all scenarios for PROJ-306
npx playwright test --grep @PROJ-306 --list   # list them (and the count)
npx playwright test --grep "@PROJ-306|@PROJ-307"   # several tickets
```

## Traceability matrix

`npm run matrix` (after a test run) writes `traceability-report/index.html` and `matrix.csv`: one row per test case
with its Jira ticket, ID, feature, type tags, whether it is automated, and its last result and run date, plus a
summary per ticket. Results are remembered in `traceability-report/history.json`, so a smoke-only run does not wipe
the last regression result of the other test cases. Set `JIRA_BASE_URL` (e.g. `https://yourcompany.atlassian.net`)
to turn ticket keys into links.

## Daily evidence

`.github/workflows/evidence.yml` runs the smoke suite every day (05:00 UTC) and the regression suite every Sunday
(02:00 UTC); it can also be started by hand from the Actions tab with either suite. Each run:

1. restores the evidence site and the result history from the `gh-pages` branch,
2. runs the suite and rebuilds the traceability matrix,
3. adds the run's Gherkin report and Playwright report under `runs/<date>-<suite>-<run number>/`,
4. removes runs older than 90 days and publishes the site to `gh-pages`.

The site's front page lists every kept run with its result and links, plus the current traceability matrix. The same
reports are also attached to the workflow run as an artifact for 30 days.

**One-time setup:** in the repository's Settings → Pages, choose "Deploy from a branch" and the `gh-pages` branch.
The site is public, like the application under test. Scheduled runs only start once the workflow is on `main`.

Pull requests and pushes to `main` run `verify` and then every automated scenario, existing and new
(`.github/workflows/playwright.yml`). This is the merge gate: a change that breaks a previously working test fails
the `test` check, and the pull request must not be merged until it passes.

**Local note:** behind the Zscaler proxy, run with `NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/zscaler.crt` when downloading browsers. Locally, tests ignore HTTPS certificate errors; on CI they don't.

## Writing tests with Claude Code (agents + skill)

The repo includes AI tooling for [Claude Code](https://claude.com/claude-code). Open Claude Code in this folder and
everything below loads automatically.

| What | Where | Purpose |
|---|---|---|
| Project rules | `CLAUDE.md` | Rules that every test must follow (Jira tags, locators, no fixed waits…). Claude and the agents read it every session. |
| Best-practices skill | `.claude/skills/playwright-best-practices/` | Playwright guidance (POM, fixtures, auth, mocking, flaky tests, CI…). Used automatically when you work on tests. |
| Test agents | `.claude/agents/` | **planner**, **generator**, **healer**: Playwright's official agents. |
| Browser tools for agents | `.mcp.json` | Lets the agents drive a real browser. Claude Code asks you to approve it the first time. |
| Seed test | `tests/seed.spec.ts` | Starting point the agents run before exploring (e.g. sign-in, base URL). Tagged `@no-jira`. |
| Test plans | `specs/` | Plans written by the planner, reviewed by you, used by the generator. |

### Typical workflow: Jira ticket → tested

**1. Prepare the seed** (once per app). Edit `tests/seed.spec.ts` so it opens your app in the state the agents
should start from, for example the logged-in home page. Also set `baseURL` in `playwright.config.ts`.

**2. Plan.** Ask Claude to use the planner with the ticket and its acceptance criteria:

> Use the playwright-test-planner agent to create a test plan for PROJ-123 "Password reset" on https://qa.myapp.com.
> Acceptance criteria: user receives reset link; link expires after 1 hour; weak passwords are rejected.

The planner explores the app in a browser and saves `specs/proj-123-password-reset.md`. **Review and edit the plan.**
It's the human checkpoint: check that every acceptance criterion has a scenario and that each scenario names its ticket.

**3. Generate.**

> Use the playwright-test-generator agent to generate tests from specs/proj-123-password-reset.md.

The generator performs each step in a real browser. `CLAUDE.md` requires the result to be Gherkin scenarios under the
ticket's `Rule`, with steps on page objects; the agent's own tooling writes plain spec files, so check its output and
ask Claude to convert anything that is not in that form. Read the generated code before committing.

**4. Run the ticket's tests.**

```bash
npm run bddgen && npx playwright test --grep @PROJ-123
```

All PROJ-123 scenarios run, because they sit under the `@PROJ-123` Rule. Check the results with
`npm run report`.

**5. Heal (when tests break).** After app changes:

> Use the playwright-test-healer agent to fix the failing scenarios in features/e2e/auth/password-reset.feature.

The healer replays failures, inspects the page, and updates locators or waits. It's told never to drop Jira tags or
weaken assertions. If the app itself is wrong, it reports a defect instead. **Review its changes.** A "fixed"
test that hides a real bug is a compliance problem.

### Using the skill

You don't need to call it explicitly. Ask normally and Claude applies it:

> Add a page object for the Leave List screen.
> This test is flaky on CI, find out why.
> Add an accessibility check to the login tests.

To force it: *"Use the playwright-best-practices skill to …"*.

### Making Claude and the agents follow the skill

The skill is guidance. These four layers make sure it's actually followed:

| Layer | Where | What it does |
|---|---|---|
| Rule | `CLAUDE.md` rules 9–11 | For every task, Claude must load the skill, look the task up in its `SKILL.md` and read every guide listed for it, put new code in the layer rule 11 gives, then pass `npm run verify` |
| Agents | `skills: playwright-best-practices` in `.claude/agents/*.md` | Planner, generator and healer start with the skill loaded and are told to read `CLAUDE.md` first |
| Hook | `.claude/settings.json` → `scripts/claude-lint-hook.sh` | After Claude or an agent edits a `.ts` file, ESLint runs on it (and the Jira tag check for tests); errors go straight back to Claude to fix |
| CI | `npm run verify` step in `.github/workflows/playwright.yml` | Lint, TypeScript type check, test case ID check and Jira tag check must pass before tests run |

Lint rules (`eslint.config.mjs`, using `eslint-plugin-playwright`) catch: missing `await` on actions and
assertions, `waitForTimeout`, `test.only`, `page.pause()`, `networkidle`, `{ force: true }`, raw CSS/XPath in
specs (keep them in page objects), non-web-first assertions, and importing from `@playwright/test` instead of
`fixtures/`.

To point Claude at specific guides, name them: *"/playwright-best-practices review pages/ against
core/page-object-model.md"*.

### Tips

- Without agents, you can also just ask: *"Write a Playwright test for PROJ-123 that checks…"*. Claude follows
  `CLAUDE.md` either way.
- Generated code is a draft. You own what gets committed, especially for audit evidence.
- Agent runs use the browser on your machine. Behind the Zscaler proxy, sites load because `ignoreHTTPSErrors`
  is on locally.

### Updating the tooling

- **Agents:** after upgrading `@playwright/test`, run `npx playwright init-agents --loop=claude` to regenerate them,
  then re-check `tests/seed.spec.ts` still has its `@no-jira` tag, and re-add `skills: playwright-best-practices` and the
  "Project rules" paragraph to each agent (regeneration overwrites them).
- **Skill:** pinned copy; see `.claude/skills/playwright-best-practices/SOURCE.txt` for the source commit. To update,
  re-download from the source repo, review the diff, and replace the folder.
