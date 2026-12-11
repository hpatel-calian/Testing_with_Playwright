/*
 * The test() that every spec and step imports (CLAUDE.md rule 7). Fixtures are split by concern and chained:
 *   api.fixture.ts     → API clients (api, anonymousApi)
 *   pages.fixture.ts   → page objects (extends the API fixtures)
 *   session.fixture.ts → @signed-out scenarios start with no session (extends the page fixtures)
 * Add a new file per concern (e.g. data.fixture.ts) and chain it here, rather than growing one large fixture.
 */
export { test, signedOut } from './session.fixture';
export { expect } from '@playwright/test';
