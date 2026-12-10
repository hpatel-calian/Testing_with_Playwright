Feature: Login

  @PROJ-306 @signed-out
  Rule: Only valid credentials sign a user in

    Background:
      Given I am on the login page

    @TC-AUTH-002 @smoke @sanity @regression
    Scenario: Valid admin credentials open the dashboard
      When I sign in as the admin user
      Then I see the "Dashboard" heading

    @TC-AUTH-003 @sanity @regression
    Scenario: A wrong password shows "Invalid credentials" and stays on the login page
      When I sign in as the admin user with a wrong password
      Then I see the login error "Invalid credentials"
      And the login form is shown

    @TC-AUTH-009 @regression
    Scenario: Logout returns to the login page
      When I sign in as the admin user
      And I log out
      Then the login form is shown
