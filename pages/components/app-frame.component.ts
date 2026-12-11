import type { Locator, Page } from '@playwright/test';

/** The OrangeHRM single-page application as a whole: the element the app renders into, and its loading spinner. */
export class AppFrameComponent {
  /**
   * First element the app has rendered. Until the app starts, #app holds only its unrendered template and the page
   * is blank; `data-v-app` is added once the app has drawn the screen.
   */
  readonly content: Locator;
  readonly spinner: Locator;

  constructor(private readonly page: Page) {
    this.content = page.locator('#app[data-v-app] > *').first();
    this.spinner = page.locator('.oxd-loading-spinner').first();
  }

  /** Waits until the app has drawn the current screen and is not showing a loading spinner. */
  async settled() {
    await this.page.waitForLoadState();
    await this.content.waitFor({ state: 'visible' });
    await this.spinner.waitFor({ state: 'hidden' });
  }
}
