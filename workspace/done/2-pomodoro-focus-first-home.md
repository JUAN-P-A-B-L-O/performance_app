# Feature: pomodoro-focus-first-home

## Goal
Reorganize the Pomodoro home screen so the timer and active focus state are immediately visible and actionable on mobile. Reduce distractions by moving reporting, account, grouping, and less frequent controls into secondary layers or collapsible sections.

## Scope
- frontend pomodoro home page
- timer entry flow and surrounding page hierarchy
- supporting secondary controls related to history, analytics, account, groups, and target management
- Includes:
- a first-viewport layout centered on the timer and current progress
- clearer prioritization between active session controls and secondary utilities
- contextual placement of summary and target information around the timer flow
- Does NOT include:
- timer engine or persistence rule changes
- analytics data model changes

## Requirements
- The timer card and current session state must be visible immediately on page entry in mobile layout
- The screen must communicate one dominant next action such as start, resume, pause, or finish
- Daily progress may remain visible, but it must not push the timer below the fold on common mobile sizes
- History, analytics, account, and group management must be accessible without occupying the highest-priority visual region
- Advanced or less frequent controls must use progressive disclosure when appropriate
- Anonymous and authenticated states must both preserve a fast path to starting a session

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement primarily in the pomodoro home page and related feature components
- Reuse the existing `TimerCard`, persistence services, and navigation patterns
- Keep summary, goal, and grouping sections available but repositioned according to task priority
- Avoid duplicating timer state logic during the visual reorganization
- Preserve current auth-aware behavior for anonymous and signed-in users

## Validation
- Verify that the timer and primary action are visible on initial load in common mobile widths
- Verify that a user can start or resume a Pomodoro with minimal scanning and taps
- Verify that history, analytics, account access, and group selection still work from their new placements
- Verify that existing session save, daily progress, and migration-related behavior remain intact

## Done Criteria
- Pomodoro home clearly prioritizes the timer flow above all other content
- Secondary controls are available without cluttering the first viewport
- Starting or resuming a session becomes the fastest action on the page
- Existing Pomodoro functionality continues to work without regression
