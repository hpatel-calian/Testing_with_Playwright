/** Test data for the sign-in screens. Real credentials come from env.users (config/env.ts), never from here. */
export const auth = {
  /** Deliberately wrong password for negative tests. */
  wrongPassword: 'not-the-admin-password',
  /** A username that does not exist. */
  unknownUsername: 'no-such-user-pw-test',
} as const;
