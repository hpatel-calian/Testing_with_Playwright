import { test as base } from './api.fixture';
import { UserMenuComponent } from '../pages/components/user-menu.component';
import { DashboardPage } from '../pages/dashboard.page';
import { LoginPage } from '../pages/login.page';
import { ResetPasswordPage } from '../pages/reset-password.page';

/*
 * Page objects as fixtures, so specs ask for them by name: async ({ loginPage }) => { ... }.
 * Add one entry per page object in pages/ (CLAUDE.md rule 11).
 */
type PageFixtures = {
  dashboardPage: DashboardPage;
  loginPage: LoginPage;
  resetPasswordPage: ResetPasswordPage;
  userMenu: UserMenuComponent;
};

export const test = base.extend<PageFixtures>({
  dashboardPage: async ({ page }, use) => use(new DashboardPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  resetPasswordPage: async ({ page }, use) => use(new ResetPasswordPage(page)),
  userMenu: async ({ page }, use) => use(new UserMenuComponent(page)),
});
