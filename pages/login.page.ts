import { expect, type Locator, type Page } from '@playwright/test';
import { Fixture, Given, Then, When } from 'playwright-bdd/decorators';
import { env } from '../config/env';
import { auth } from '../test-data/auth';
import { BasePage } from './base.page';

type LoginField = 'Username' | 'Password';

/** OrangeHRM sign-in screen (/auth/login). */
export
@Fixture('loginPage')
class LoginPage extends BasePage {
  readonly heading: Locator;
  readonly username: Locator;
  readonly password: Locator;
  readonly loginButton: Locator;
  /** Banner shown when the credentials are rejected ("Invalid credentials"). */
  readonly errorAlert: Locator;
  /** "Forgot your password?" (rendered as text, not a link). */
  readonly forgotPassword: Locator;

  constructor(page: Page) {
    super(page, '/web/index.php/auth/login');
    this.heading = page.getByRole('heading', { name: 'Login' });
    this.username = page.getByRole('textbox', { name: 'Username' });
    this.password = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorAlert = page.getByRole('alert');
    this.forgotPassword = page.getByText('Forgot your password?');
  }

  /** Opens the sign-in screen and waits until the form is ready. */
  @Given('I am on the login page')
  async goto() {
    await super.goto();
    await expect(this.loginButton).toBeVisible();
  }

  async login(username: string, password: string) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.loginButton.click();
  }

  @When('I sign in as the admin user')
  async loginAsAdmin() {
    await this.login(env.users.admin.username, env.users.admin.password);
  }

  @When('I sign in as the admin user with a wrong password')
  async loginWithWrongPassword() {
    await this.login(env.users.admin.username, auth.wrongPassword);
  }

  @When('I sign in with an unknown username')
  async loginWithUnknownUsername() {
    await this.login(auth.unknownUsername, auth.wrongPassword);
  }

  @When('I submit the login form empty')
  async submitEmpty() {
    await this.loginButton.click();
  }

  @When('I submit the login form with a username only')
  async submitWithoutPassword() {
    await this.username.fill(env.users.admin.username);
    await this.loginButton.click();
  }

  @When('I ask to reset a forgotten password')
  async openForgotPassword() {
    await this.forgotPassword.click();
  }

  /**
   * Validation message under a field (e.g. "Required"). OrangeHRM's labels are not linked to their inputs, so the
   * message is found inside the form group that shows the label.
   */
  fieldError(field: LoginField): Locator {
    return this.page
      .locator('.oxd-input-group')
      .filter({ has: this.page.locator('label', { hasText: new RegExp(`^${field}$`) }) })
      .locator('.oxd-input-field-error-message');
  }

  @Then('the login form is shown')
  async expectShown() {
    await this.expectUrl();
    await expect(this.loginButton).toBeVisible();
  }

  @Then('the login form shows Username, a masked Password, Login and Forgot your password')
  async expectFormFields() {
    await expect(this.heading).toBeVisible();
    await expect(this.username).toBeVisible();
    await expect(this.password).toBeVisible();
    await expect(this.password).toHaveAttribute('type', 'password');
    await expect(this.loginButton).toBeVisible();
    await expect(this.forgotPassword).toBeVisible();
  }

  @Then('I see the login error {string}')
  async expectError(message: string) {
    await expect(this.errorAlert).toContainText(message);
  }

  @Then('I see {string} under the {string} field')
  async expectFieldError(message: string, field: LoginField) {
    await expect(this.fieldError(field)).toHaveText(message);
  }

  @Then('I see no message under the {string} field')
  async expectNoFieldError(field: LoginField) {
    await expect(this.fieldError(field)).toBeHidden();
  }
}
