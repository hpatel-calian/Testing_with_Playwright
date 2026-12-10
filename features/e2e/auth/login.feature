Feature: Login

  @PROJ-306 @signed-out
  Rule: Only valid credentials sign a user in

    Background:
      Given I am on the login page

    @TC-AUTH-001 @smoke @regression
    Scenario: The login form shows Username, a masked Password, Login and Forgot your password
      Then the login form shows Username, a masked Password, Login and Forgot your password

    @TC-AUTH-002 @smoke @sanity @regression
    Scenario: Valid admin credentials open the dashboard
      When I sign in as the admin user
      Then the dashboard is shown

    @TC-AUTH-003 @sanity @regression
    Scenario: A wrong password shows "Invalid credentials" and stays on the login page
      When I sign in as the admin user with a wrong password
      Then I see the login error "Invalid credentials"
      And the login form is shown

    @TC-AUTH-004 @regression
    Scenario: An unknown username shows "Invalid credentials"
      When I sign in with an unknown username
      Then I see the login error "Invalid credentials"

    @TC-AUTH-005 @regression
    Scenario: Login with empty fields shows Required under Username and Password
      When I submit the login form empty
      Then I see "Required" under the "Username" field
      And I see "Required" under the "Password" field

    @TC-AUTH-006 @regression
    Scenario: Login without a password shows Required under Password only
      When I submit the login form with a username only
      Then I see "Required" under the "Password" field
      And I see no message under the "Username" field

    @TC-AUTH-007 @regression
    Scenario: "Forgot your password?" opens Reset Password, and Cancel returns to login
      When I ask to reset a forgotten password
      Then the reset password page is shown
      And I see the "Reset Password" heading
      When I cancel the password reset
      Then the login form is shown

    @TC-AUTH-008 @regression
    Scenario: A signed-out user opening the dashboard is sent to login
      When I open the dashboard
      Then the login form is shown

    @TC-AUTH-009 @regression
    Scenario: Logout returns to login, and the dashboard needs signing in again
      When I sign in as the admin user
      And I log out
      Then the login form is shown
      When I open the dashboard
      Then the login form is shown
