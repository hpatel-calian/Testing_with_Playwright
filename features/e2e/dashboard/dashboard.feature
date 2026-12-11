Feature: Dashboard

  @PROJ-100
  Rule: A signed-in user lands on a dashboard with its widgets and a side menu to reach every module

    Background:
      Given I open the dashboard

    @TC-DASH-001 @smoke @sanity @regression
    Scenario: The dashboard opens after sign-in with its heading and footer
      Then the dashboard is shown
      And I see the "Dashboard" heading
      And the footer shows the OrangeHRM version text

    @TC-DASH-002 @smoke @regression
    Scenario: All seven dashboard widgets are shown with their titles
      Then I see these dashboard widgets
        | Time at Work                      |
        | My Actions                        |
        | Quick Launch                      |
        | Buzz Latest Posts                 |
        | Employees on Leave Today          |
        | Employee Distribution by Sub Unit |
        | Employee Distribution by Location |

    @TC-DASH-008 @smoke @regression
    Scenario: The side menu lists the application modules and a module link opens its screen
      Then the side menu lists these modules
        | Admin       |
        | PIM         |
        | Leave       |
        | Time        |
        | Recruitment |
        | My Info     |
        | Performance |
        | Dashboard   |
        | Directory   |
        | Maintenance |
        | Claim       |
        | Buzz        |
      When I open the "PIM" module from the side menu
      Then I see the "PIM" heading
      When I open the "Dashboard" module from the side menu
      Then the dashboard is shown

    @TC-DASH-009 @regression
    Scenario: Searching the side menu filters the modules
      When I search the side menu for "Lea"
      Then only the "Leave" module is listed in the side menu
      When I search the side menu for "zzzz"
      Then no module is listed in the side menu
      When I clear the side menu search
      Then the side menu lists these modules
        | Admin       |
        | PIM         |
        | Leave       |
        | Time        |
        | Recruitment |
        | My Info     |
        | Performance |
        | Dashboard   |
        | Directory   |
        | Maintenance |
        | Claim       |
        | Buzz        |

    @TC-DASH-010 @regression
    Scenario: The side menu can be collapsed and expanded
      When I collapse the side menu
      Then the side menu is collapsed
      When I expand the side menu
      Then the side menu is expanded
