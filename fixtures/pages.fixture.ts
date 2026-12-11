import { test as base } from './api.fixture';
import { AppFrameComponent } from '../pages/components/app-frame.component';
import { SideMenuComponent } from '../pages/components/side-menu.component';
import { UserMenuComponent } from '../pages/components/user-menu.component';
import { DashboardPage } from '../pages/dashboard.page';
import { LoginPage } from '../pages/login.page';
import { ResetPasswordPage } from '../pages/reset-password.page';

/*
 * Page objects as fixtures, so specs ask for them by name: async ({ loginPage }) => { ... }.
 * Add one entry per page object in pages/ (CLAUDE.md rule 11).
 */
type PageFixtures = {
  appFrame: AppFrameComponent;
  dashboardPage: DashboardPage;
  loginPage: LoginPage;
  resetPasswordPage: ResetPasswordPage;
  sideMenu: SideMenuComponent;
  userMenu: UserMenuComponent;
};

export const test = base.extend<PageFixtures>({
  appFrame: async ({ page }, use) => use(new AppFrameComponent(page)),
  dashboardPage: async ({ page }, use) => use(new DashboardPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  resetPasswordPage: async ({ page }, use) => use(new ResetPasswordPage(page)),
  sideMenu: async ({ page }, use) => use(new SideMenuComponent(page)),
  userMenu: async ({ page }, use) => use(new UserMenuComponent(page)),
});
