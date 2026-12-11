import type { Locator, Page } from '@playwright/test';
import { Fixture, Then, When } from 'playwright-bdd/decorators';
import { BasePage } from './base.page';

/** "Reset Password" screen (/auth/requestPasswordResetCode), opened from "Forgot your password?" on login. */
export
@Fixture('resetPasswordPage')
class ResetPasswordPage extends BasePage {
  readonly cancelButton: Locator;

  constructor(page: Page) {
    super(page, '/web/index.php/auth/requestPasswordResetCode');
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
  }

  @When('I cancel the password reset')
  async cancel() {
    await this.cancelButton.click();
  }

  @Then('the reset password page is shown')
  async expectShown() {
    await this.expectUrl();
  }
}
