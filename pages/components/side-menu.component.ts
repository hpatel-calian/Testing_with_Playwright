import { expect, type Locator, type Page } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { Fixture, Then, When } from 'playwright-bdd/decorators';

/** The module menu on the left of every signed-in screen (Admin, PIM, Leave, ...), with its search and collapse toggle. */
export
@Fixture('sideMenu')
class SideMenuComponent {
  readonly menu: Locator;
  /** One link per module. Matched by position, not by name, because a collapsed menu removes the link names. */
  readonly moduleLinks: Locator;
  readonly search: Locator;
  /** The toggle that collapses and expands the menu. It has no accessible name, hence the class selector. */
  readonly toggle: Locator;

  constructor(page: Page) {
    this.menu = page.getByRole('navigation', { name: 'Sidepanel' });
    this.moduleLinks = this.menu.getByRole('listitem').getByRole('link');
    this.search = this.menu.getByRole('textbox', { name: 'Search' });
    this.toggle = page.locator('.oxd-main-menu-button');
  }

  moduleLink(name: string): Locator {
    return this.menu.getByRole('link', { name, exact: true });
  }

  /** The visible module label. Collapsing hides it (the link itself stays, but loses its name). */
  private moduleLabel(name: string): Locator {
    return this.menu.getByText(name, { exact: true });
  }

  @When('I open the {string} module from the side menu')
  async openModule(name: string) {
    await this.moduleLink(name).click();
  }

  @When('I search the side menu for {string}')
  async searchFor(term: string) {
    await this.search.fill(term);
  }

  /** Empties the search box. The icon button next to it has no accessible name, and clearing the box does the same. */
  @When('I clear the side menu search')
  async clearSearch() {
    await this.search.fill('');
  }

  @When('I collapse the side menu')
  async collapse() {
    await this.toggle.click();
  }

  @When('I expand the side menu')
  async expand() {
    await this.toggle.click();
  }

  @Then('the side menu lists these modules')
  async expectModules(modules: DataTable) {
    await expect(this.moduleLinks).toHaveText(modules.raw().flat());
  }

  @Then('only the {string} module is listed in the side menu')
  async expectOnlyModule(name: string) {
    await expect(this.moduleLinks).toHaveText([name]);
  }

  @Then('no module is listed in the side menu')
  async expectNoModules() {
    await expect(this.moduleLinks).toHaveCount(0);
  }

  /** Collapsed: the search box and the module labels disappear. */
  @Then('the side menu is collapsed')
  async expectCollapsed() {
    await expect(this.search).toBeHidden();
    await expect(this.moduleLabel('Admin')).toBeHidden();
  }

  @Then('the side menu is expanded')
  async expectExpanded() {
    await expect(this.search).toBeVisible();
    await expect(this.moduleLabel('Admin')).toBeVisible();
  }
}
