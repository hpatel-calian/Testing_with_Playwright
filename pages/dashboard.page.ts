import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { Fixture, Then, When } from 'playwright-bdd/decorators';
import { BasePage } from './base.page';

/** OrangeHRM dashboard (/dashboard/index), the landing screen after signing in. */
export
@Fixture('dashboardPage')
class DashboardPage extends BasePage {
  readonly heading: Locator;
  /** Footer line "OrangeHRM OS <version>". Only the prefix is checked, because the version changes. */
  readonly footerVersion: Locator;

  constructor(page: Page) {
    super(page, '/web/index.php/dashboard/index');
    this.heading = page.getByRole('heading', { name: 'Dashboard' });
    this.footerVersion = page.getByText(/^OrangeHRM OS/);
  }

  /** A widget title. Titles are plain paragraphs, not headings. */
  widgetTitle(title: string): Locator {
    return this.page.getByText(title, { exact: true });
  }

  /** Opens the dashboard address directly. A signed-out user is redirected to the login page. */
  @When('I open the dashboard')
  async goto() {
    await super.goto();
  }

  @Then('the dashboard is shown')
  async expectShown() {
    await this.expectUrl();
    await expect(this.heading).toBeVisible();
  }

  @Then('I see these dashboard widgets')
  async expectWidgets(widgets: DataTable) {
    for (const title of widgets.raw().flat()) {
      await expect(this.widgetTitle(title)).toBeVisible();
    }
  }

  @Then('the footer shows the OrangeHRM version text')
  async expectFooter() {
    await expect(this.footerVersion).toBeVisible();
  }
}
