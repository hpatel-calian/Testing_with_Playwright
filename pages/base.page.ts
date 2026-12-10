import { expect, type Page } from '@playwright/test';
import { Then } from 'playwright-bdd/decorators';

/**
 * Base class for page objects: one subclass per OrangeHRM screen, named <screen>.page.ts, e.g.
 *
 *   export @Fixture('loginPage') class LoginPage extends BasePage {
 *     readonly username = this.page.getByPlaceholder('Username');
 *     constructor(page: Page) { super(page, '/web/index.php/auth/login'); }
 *     @When('I sign in as the admin user') async loginAsAdmin() { ... }
 *   }
 *
 * Page objects hold locators, actions and the Gherkin steps for their screen. Only `Then` step methods assert.
 * Steps defined here are shared: every screen inherits them.
 * Reusable UI parts shared by several screens go in pages/components/<part>.component.ts.
 */
export abstract class BasePage {
  constructor(
    protected readonly page: Page,
    /** Path under BASE_URL, e.g. '/web/index.php/dashboard/index'. */
    readonly path: string,
  ) {}

  /** Opens this screen. */
  async goto() {
    await this.page.goto(this.path);
  }

  /** Waits until the browser is on this screen's address. For use in the subclass's own `Then` step. */
  protected async expectUrl() {
    await expect(this.page).toHaveURL((url) => url.pathname.endsWith(this.path));
  }

  @Then('I see the {string} heading')
  async expectHeading(name: string) {
    await expect(this.page.getByRole('heading', { name })).toBeVisible();
  }
}
