import { test as base } from './pages.fixture';

/** A browser session with nobody signed in. */
export const signedOut = { storageState: { cookies: [], origins: [] } };

/*
 * Scenarios start signed in as admin (the session saved by tests/auth.setup.ts). Tag a Feature, Rule or Scenario
 * with @signed-out to start with no session, e.g. for the login screens.
 */
export const test = base.extend({
  storageState: async ({ $tags, storageState }, use) => {
    await use($tags.includes('@signed-out') ? signedOut.storageState : storageState);
  },
});
