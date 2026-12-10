import { createBdd } from 'playwright-bdd';
import { expect, test } from '../../fixtures';

const { AfterStep } = createBdd(test);

/*
 * Evidence: a screenshot after every Gherkin step, attached to the Cucumber and Playwright reports.
 * A step often ends while the browser is still navigating (e.g. right after clicking Login), when Chromium cannot
 * capture the page, so the capture is retried until the page settles.
 */
AfterStep(async ({ page, $testInfo, $step }) => {
  let body: Buffer | undefined;
  await expect(async () => {
    await page.waitForLoadState();
    body = await page.screenshot();
  }).toPass({ timeout: 15_000 });
  await $testInfo.attach(`After: ${$step.title}`, { contentType: 'image/png', body });
});
