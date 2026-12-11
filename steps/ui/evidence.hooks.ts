import { createBdd } from 'playwright-bdd';
import { expect, test } from '../../fixtures';

const { AfterStep } = createBdd(test);

/*
 * Evidence: a screenshot after every Gherkin step, attached to the Cucumber and Playwright reports.
 * A step often ends while the browser is still moving to the next screen (e.g. right after clicking Login). The
 * capture waits until the app has drawn the screen, and is retried because a navigation can restart that wait.
 */
AfterStep(async ({ page, appFrame, $testInfo, $step }) => {
  let body: Buffer | undefined;
  await expect(async () => {
    await appFrame.settled();
    body = await page.screenshot();
  }).toPass({ timeout: 15_000 });
  await $testInfo.attach(`After: ${$step.title}`, { contentType: 'image/png', body });
});
