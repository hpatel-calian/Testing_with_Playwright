# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ../.features-gen/chromium/features/e2e/dashboard/dashboard.feature.spec.js >> Dashboard >> A signed-in user lands on a dashboard with its widgets and a side menu to reach every module >> The dashboard opens after sign-in with its heading and footer
- Location: .features-gen/chromium/features/e2e/dashboard/dashboard.feature.spec.js:12:9

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected: predicate to succeed
Received: "https://opensource-demo.orangehrmlive.com/web/index.php/auth/login"
Timeout:  10000ms

```

# Page snapshot

```yaml
- generic [ref=e4]:
  - generic [ref=e6]:
    - img "company-branding" [ref=e8]
    - generic [ref=e9]:
      - heading "Login" [level=5] [ref=e10]
      - generic [ref=e11]:
        - generic [ref=e13]:
          - paragraph [ref=e14]: "Username : Admin"
          - paragraph [ref=e15]: "Password : admin123"
        - generic [ref=e16]:
          - generic [ref=e18]:
            - generic [ref=e19]:
              - generic [ref=e20]: 
              - generic [ref=e21]: Username
            - textbox "Username" [active] [ref=e23]
          - generic [ref=e25]:
            - generic [ref=e26]:
              - generic [ref=e27]: 
              - generic [ref=e28]: Password
            - textbox "Password" [ref=e30]
          - button "Login" [ref=e32] [cursor=pointer]
          - paragraph [ref=e34] [cursor=pointer]: Forgot your password?
      - generic [ref=e35]:
        - generic [ref=e36]:
          - link [ref=e37] [cursor=pointer]:
            - /url: https://www.linkedin.com/company/orangehrm/mycompany/
          - link [ref=e40] [cursor=pointer]:
            - /url: https://www.facebook.com/OrangeHRM/
          - link [ref=e43] [cursor=pointer]:
            - /url: https://twitter.com/orangehrm?lang=en
          - link [ref=e46] [cursor=pointer]:
            - /url: https://www.youtube.com/c/OrangeHRMInc
        - generic [ref=e49]:
          - paragraph [ref=e50]: OrangeHRM OS 5.9.1
          - paragraph [ref=e51]:
            - text: © 2005 - 2026
            - link "OrangeHRM, Inc" [ref=e52] [cursor=pointer]:
              - /url: http://www.orangehrm.com
            - text: . All rights reserved.
  - img "orangehrm-logo" [ref=e54]
```

# Test source

```ts
  1  | import { expect, type Page } from '@playwright/test';
  2  | import { Then } from 'playwright-bdd/decorators';
  3  | 
  4  | /**
  5  |  * Base class for page objects: one subclass per OrangeHRM screen, named <screen>.page.ts, e.g.
  6  |  *
  7  |  *   export @Fixture('loginPage') class LoginPage extends BasePage {
  8  |  *     readonly username = this.page.getByPlaceholder('Username');
  9  |  *     constructor(page: Page) { super(page, '/web/index.php/auth/login'); }
  10 |  *     @When('I sign in as the admin user') async loginAsAdmin() { ... }
  11 |  *   }
  12 |  *
  13 |  * Page objects hold locators, actions and the Gherkin steps for their screen. Only `Then` step methods assert.
  14 |  * Steps defined here are shared: every screen inherits them.
  15 |  * Reusable UI parts shared by several screens go in pages/components/<part>.component.ts.
  16 |  */
  17 | export abstract class BasePage {
  18 |   constructor(
  19 |     protected readonly page: Page,
  20 |     /** Path under BASE_URL, e.g. '/web/index.php/dashboard/index'. */
  21 |     readonly path: string,
  22 |   ) {}
  23 | 
  24 |   /** Opens this screen. */
  25 |   async goto() {
  26 |     await this.page.goto(this.path);
  27 |   }
  28 | 
  29 |   /** Waits until the browser is on this screen's address. For use in the subclass's own `Then` step. */
  30 |   protected async expectUrl() {
> 31 |     await expect(this.page).toHaveURL((url) => url.pathname.endsWith(this.path));
     |                             ^ Error: expect(page).toHaveURL(expected) failed
  32 |   }
  33 | 
  34 |   @Then('I see the {string} heading')
  35 |   async expectHeading(name: string) {
  36 |     await expect(this.page.getByRole('heading', { name })).toBeVisible();
  37 |   }
  38 | }
  39 | 
```