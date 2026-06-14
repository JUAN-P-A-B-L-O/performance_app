# Feature: mobile-first-app-shell

## Goal
Create a consistent mobile-first application shell that puts the most relevant content and primary action at the top/center of the viewport. Reduce navigation friction by moving secondary destinations and utilities into patterns that do not compete with core flows.

## Scope
- frontend shared layout and navigation shell
- pomodoro and gym route containers
- global navigation behavior and screen framing
- Includes:
- a shared mobile-first shell structure for authenticated product areas
- clear placement for primary content, primary action, back navigation, and secondary navigation
- a lightweight secondary navigation pattern such as bottom navigation, overflow menu, or contextual submenu
- Does NOT include:
- redesign of every feature screen internals beyond what is needed to integrate the shell
- backend or API changes

## Requirements
- Main product routes must render inside a consistent mobile-first shell
- The top portion of the screen must prioritize the current screen purpose and its main action
- Secondary destinations must not displace the primary content from the initial viewport
- Navigation to other major areas must remain fast on mobile with minimal taps
- Screen framing must support safe areas, thumb reach, and sticky navigation where useful
- Direct route access and nested routes must still behave correctly with back navigation and fallback behavior

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in shared frontend layout and navigation components
- Reuse the existing `AppShell`, `BackButton`, and route organization where possible
- Introduce shell-level slots or regions for primary header content, main content, and secondary navigation
- Avoid duplicating navigation logic inside individual pages
- Keep the shell adaptable for both Pomodoro and Gym modules without tightly coupling it to one feature

## Validation
- Verify that authenticated product routes render inside a consistent shell on mobile widths first
- Verify that the main content or primary action is visible without scrolling on key screens
- Verify that secondary navigation remains accessible but does not visually dominate the first viewport
- Verify that existing route transitions, back behavior, and protected routes still work

## Done Criteria
- Main app areas share a consistent mobile-first shell
- Primary content is visually prioritized in the initial viewport
- Secondary navigation no longer competes with primary task execution
- Existing navigation behavior continues to work without regressions
