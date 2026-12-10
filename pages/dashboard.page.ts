import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { Fixture, Then, When } from 'playwright-bdd/decorators';
import { BasePage } from './base.page';

/** OrangeHRM dashboard (/dashboard/index), the landing screen after signing in. */
export
@Fixture('dashboardPage')
class DashboardPage extends BasePage {
  readonly heading: Locator;

  constructor(page: Page) {
    super(page, '/web/index.php/dashboard/index');
    this.heading = page.getByRole('heading', { name: 'Dashboard' });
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
}
