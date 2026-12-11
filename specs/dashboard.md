# Dashboard test plan

## Application Overview

Seed: tests/seed.spec.ts

Feature file (proposed): features/e2e/dashboard/dashboard.feature

Page: /web/index.php/dashboard/index (OrangeHRM OS 5.9.1 public demo). Scenarios start signed in as admin (saved session from tests/auth.setup.ts). The plan is read-only: no record is created, edited or deleted, nobody punches in or out, nothing is posted to Buzz and no configuration is saved. The signed-out redirect is already covered by @TC-AUTH-008 and logout by @TC-AUTH-009; they are only referenced here.

Real widget list (7, in page order): Time at Work, My Actions, Quick Launch, Buzz Latest Posts, Employees on Leave Today, Employee Distribution by Sub Unit, Employee Distribution by Location. Footer: "OrangeHRM OS 5.9.1" and a link "OrangeHRM, Inc".

Locator notes (observed in the accessibility tree):
- Page heading: getByRole('heading', { name: 'Dashboard', level: 6 }) in the banner; the existing DashboardPage.heading already matches it. Widget titles are plain paragraphs (NOT headings): use getByText('Time at Work') etc., scoped if needed.
- Side menu: navigation "Sidepanel" with links Admin, PIM, Leave, Time, Recruitment, My Info, Performance, Dashboard, Directory, Maintenance, Claim, Buzz (12). Search box: textbox "Search". Its clear button has no accessible name (name is an icon-font glyph).
- Top bar: button "Upgrade" (inside a link without name), navigation "Topbar Menu" whose button is an icon with NO accessible name. The Help icon is <button title="Help"> but Playwright's getByRole('button', { name: 'Help' }) found 0 matches, so it needs getByTitle('Help') or a CSS class. User drop-down trigger (avatar "profile picture" + user name) has NO role/name: .oxd-userdropdown-tab (already used in UserMenuComponent). Menu opens as role menu with menuitems About, Support, Change Password, Logout. Sidebar toggle (hamburger) is an unnamed button: .oxd-main-menu-button.
- Quick Launch: six buttons with accessible names Assign Leave, Leave List, Timesheets, Apply Leave, My Leave, My Timesheet (getByRole('button', { name })).
- My Actions: each row has an unnamed icon button plus a paragraph like "(n) Pending Self Review"; the clickable text works with getByText(/Pending Self Review|Candidate to Interview/). When empty: image "No Content" and text "No Pending Actions to Perform".
- Time at Work: unnamed stopwatch icon button (.orangehrm-attendance-card-action); DO NOT click it in automation (it opens the punch in/out flow). Texts "This Week" and a punch status paragraph are visible.
- Employees on Leave Today: the configuration (gear) icon is a div, not a button, with no role or name: needs .emp-leave-chart plus its icon class. It opens a dialog titled "Employees on Leave Today" with section "Configurations", checkbox "Only show accessible employees on leave for other users" (label), buttons Cancel and Save, and a close button "x" with no accessible name (.oxd-dialog-close-button).
- Distribution charts are <canvas> (no role or aria-label). The legend renders as a list: listitems whose inner generic carries the name as title (e.g. "Engineering"). Slices and tooltips cannot be asserted reliably.
- Buzz Latest Posts: author block (profile picture, name, timestamp) is clickable but has no role; post text is a paragraph.

Page behaviour observed:
- Widgets load asynchronously after the page frame; My Actions initially shows "No Pending Actions to Perform" before real content arrives. Wait on a web-first assertion for a stable widget element (for example the Quick Launch button) rather than the frame.
- Pressing Escape does NOT close the user drop-down (menu stayed open); it closes by clicking an item or elsewhere.
- Admin on the demo was already "Punched In" with an absurd duration, so Time at Work content is unpredictable.

## Test Scenarios

### 1. PROJ-100 Dashboard

**Seed:** `tests/seed.spec.ts`

#### 1.1. TC-DASH-001 The dashboard opens after sign-in with its heading and footer

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @smoke @sanity @regression. Note: automate. Given the saved admin session, When I open the dashboard
    - expect: Then the dashboard is shown
    - expect: And I see the "Dashboard" heading
    - expect: And the footer shows the OrangeHRM version text (assert only the 'OrangeHRM OS' prefix, never the number)

#### 1.2. TC-DASH-002 All seven dashboard widgets are shown with their titles

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @smoke @regression. Note: automate. When I open the dashboard
    - expect: Then I see the dashboard widgets Time at Work, My Actions, Quick Launch, Buzz Latest Posts, Employees on Leave Today, Employee Distribution by Sub Unit and Employee Distribution by Location
    - expect: Titles are paragraphs, so use getByText. Assert titles only, not content. Risk: widgets load asynchronously, use web-first assertions.

#### 1.3. TC-DASH-003 Quick Launch offers the six shortcuts

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @regression. Note: automate. When I open the dashboard
    - expect: Then Quick Launch offers Assign Leave, Leave List, Timesheets, Apply Leave, My Leave and My Timesheet
    - expect: Locators: getByRole('button', { name }). Not data dependent for admin.

#### 1.4. TC-DASH-004 A Quick Launch shortcut opens its screen (outline of 6 examples)

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @smoke (Leave List example only) @regression. Note: automate as a Scenario Outline. Given I am on the dashboard; When I use the Quick Launch shortcut <shortcut>
    - expect: Then the <screen> screen is shown (URL ends with the path, heading shown)
    - expect: Observed: Assign Leave -> /leave/assignLeave (headings Leave, Assign Leave); Leave List -> /leave/viewLeaveList (Leave List); Timesheets -> /time/viewEmployeeTimesheet (Timesheets, Select Employee); Apply Leave -> /leave/applyLeave (Apply Leave); My Leave -> /leave/viewMyLeaveList (My Leave List); My Timesheet -> /time/viewMyTimesheet (My Timesheet).
    - expect: Read-only: only navigate, do not submit forms. Not data dependent.

#### 1.5. TC-DASH-005 A My Actions item opens the screen that needs the user's attention

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @regression. Note: automate with a conditional guard OR manual. DATA DEPENDENT. When I open the dashboard and click a pending action in My Actions
    - expect: Then the related screen is shown. Observed: 'Pending Self Review' -> /performance/myPerformanceReview (My Reviews); 'Candidate to Interview' -> /recruitment/viewCandidates?statusId=4 (Candidates).
    - expect: If the demo has no pending actions, the widget shows 'No Pending Actions to Perform' with a No Content image: assert that instead. The set of actions and their counts change with demo data, so do not assert them. Flaky risk: high. Better as an integration test comparing the widget with the API.

#### 1.6. TC-DASH-006 The distribution charts show a legend for their groups

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @regression. Note: automate legend only; chart rendering itself is manual. When I open the dashboard
    - expect: Then the Employee Distribution by Sub Unit chart shows a legend with at least one entry
    - expect: And the Employee Distribution by Location chart shows a legend with at least one entry
    - expect: Legend items are listitems in each widget; the canvas has no role or accessible name (needs the canvas tag if it is to be checked as visible). Do not assert entry names or counts (demo data). Slices, colours and tooltips are canvas drawn: manual visual check only.

#### 1.7. TC-DASH-007 The Employees on Leave Today configuration dialog opens and Cancel closes it

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @regression. Note: automate. When I open the dashboard and open the configuration of the Employees on Leave Today widget
    - expect: Then a dialog titled 'Employees on Leave Today' with 'Configurations' and the checkbox 'Only show accessible employees on leave for other users' is shown
    - expect: When I cancel the configuration; Then the dialog is closed and the dashboard is still shown
    - expect: NEVER press Save: it changes shared configuration. The gear icon has no role or accessible name (CSS class inside .emp-leave-chart needed). Cancel is getByRole('button', { name: 'Cancel' }).

#### 1.8. TC-DASH-008 The side menu lists the application modules and a module link opens its screen

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @smoke @regression. Note: automate. When I open the dashboard
    - expect: Then the side menu lists Admin, PIM, Leave, Time, Recruitment, My Info, Performance, Dashboard, Directory, Maintenance, Claim and Buzz
    - expect: When I open the PIM module from the side menu, Then the PIM screen is shown; When I open the Dashboard module from the side menu, Then the dashboard is shown
    - expect: Menu links are getByRole('link', { name }) in navigation 'Sidepanel'. Entries depend on the user role; admin sees all 12 (a non-admin would see fewer).

#### 1.9. TC-DASH-009 Searching the side menu filters the modules

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @regression. Note: automate. When I open the dashboard and search the side menu for 'Lea'
    - expect: Then only the Leave module remains in the side menu
    - expect: When I search the side menu for a term that matches nothing (e.g. 'zzzz'), Then no module is listed
    - expect: When I clear the search, Then all modules are listed again
    - expect: Search box: getByRole('textbox', { name: 'Search' }). The clear button has no accessible name (CSS needed). Observed: 'Lea' leaves only Leave; 'zzzz' leaves an empty list with no message.

#### 1.10. TC-DASH-010 The side menu can be collapsed and expanded

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @regression. Note: automate (low value, could be manual). When I open the dashboard and collapse the side menu
    - expect: Then the side menu is collapsed (class oxd-sidepanel toggled; module labels hidden)
    - expect: When I expand the side menu, Then the module names are visible again
    - expect: The toggle button has no accessible name (.oxd-main-menu-button), and the collapsed state is only visible through a CSS class or a hidden label, so the assertion needs a visibility check on a link label.

#### 1.11. TC-DASH-011 The user drop-down offers About, Support, Change Password and Logout

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @smoke @regression. Note: automate (extend UserMenuComponent). When I open the dashboard and open the user drop-down
    - expect: Then the menu offers About, Support, Change Password and Logout
    - expect: The trigger has no accessible name (.oxd-userdropdown-tab, already in UserMenuComponent). Escape does not close the menu: close it by choosing an item. The user's display name in the top bar is demo data: assert only that a name and a profile picture are shown, not the text. Logout itself is covered by @TC-AUTH-009 (When I log out / Then the login form is shown).

#### 1.12. TC-DASH-012 The About dialog opens from the user drop-down and can be closed

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @regression. Note: automate. When I open the About dialog from the user drop-down
    - expect: Then a dialog titled 'About' is shown (loads company, version, employee counts: do not assert values)
    - expect: When I close the About dialog, Then it is closed
    - expect: The close 'x' button has no accessible name (.oxd-dialog-close-button). The dialog content loaded slowly after opening, so assert on the title, not on content. Not data dependent if only the title is asserted.

#### 1.13. TC-DASH-013 Change Password and Support open from the user drop-down

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @regression. Note: automate (Scenario Outline of 2 examples). When I choose <item> from the user drop-down
    - expect: Then the <screen> screen is shown. Observed: Change Password -> /pim/updatePassword; Support -> /help/support (its page showed no heading in my capture, so assert the URL only, or confirm a heading manually before automating).
    - expect: Read-only: do not submit the change password form.

#### 1.14. TC-DASH-014 Buzz Latest Posts shows recent posts and links to Buzz

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @regression. Note: automate with caution. DATA DEPENDENT. When I open the dashboard
    - expect: Then the Buzz Latest Posts widget shows at least one post with an author, a time and text, or an empty state
    - expect: When I open the author of a post, Then the Buzz screen (/buzz/viewBuzz) is shown
    - expect: The clickable author block has no role or name (needs CSS class .orangehrm-buzz-widget-header); clicking the post text did nothing. Never post or like from here. Content, authors and times are demo data and change when the demo is reset.

#### 1.15. TC-DASH-015 Time at Work shows the punch status and weekly summary

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @regression. Note: MANUAL (tag @manual). When I open the dashboard
    - expect: Then Time at Work shows the punch status, today's total and a 'This Week' range with a week total
    - expect: Hours, status and dates are data dependent: the admin was already 'Punched In' with an implausible value ('167h 40m Today'). The stopwatch icon button has no accessible name (.orangehrm-attendance-card-action) and leads to the punch in/out flow, which changes data: do NOT click it in automation. Better as an integration test comparing the widget with the attendance API.

#### 1.16. TC-DASH-016 Chart tooltips and slice rendering are drawn correctly

**File:** `features/e2e/dashboard/dashboard.feature`

**Steps:**
  1. Tags: @manual @regression. Note: MANUAL. When I open the dashboard and hover over a slice of each distribution chart
    - expect: Then a tooltip names the group and its count, and the legend colours match the slices
    - expect: Canvas content cannot be asserted reliably with DOM locators; a visual screenshot comparison would break whenever demo data changes.
