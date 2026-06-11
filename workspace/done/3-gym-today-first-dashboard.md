# Feature: gym-today-first-dashboard

## Goal
Transform the Gym dashboard into a mobile-first action screen centered on what the user should do now, especially starting or resuming today’s workout. Make analytics, history, and supporting information available without competing with the immediate training flow.

## Scope
- frontend gym dashboard page
- workout entry points and dashboard information hierarchy
- supporting access to analytics, history, recovery, goals, and other secondary destinations
- Includes:
- a dominant “today” area with the next workout or most relevant current action
- prioritization for starting a session, resuming one, or resolving missing program setup
- reduced visual competition among dashboard cards
- Does NOT include:
- changes to workout domain rules or saved workout structure
- full redesign of all downstream gym pages

## Requirements
- The dashboard must present a clear primary action tied to the user’s current workout context
- If a workout is available today, the start or resume action must be visible in the initial viewport
- If no workout is available, the dashboard must show the most relevant fallback action such as program setup
- Secondary insights like weight trends, nutrition summaries, and analytics must remain accessible but lower in emphasis
- The layout must reduce equal-weight cards competing for attention on mobile
- Edge states such as no program, incomplete program day, or no data must still guide the user toward a meaningful next step

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement primarily in the gym dashboard page and related reusable dashboard components
- Reuse existing workout start routes, repository reads, and summary components where possible
- Introduce stronger hierarchy for “today”, “next action”, and “supporting insights”
- Avoid duplicating workout decision logic already derived from program and session data
- Keep the dashboard compatible with current gym routes and data sources

## Validation
- Verify that the dashboard exposes a clear immediate action on mobile without scrolling
- Verify that start, resume, and fallback setup flows route correctly from the new hierarchy
- Verify that secondary cards still render correctly and remain reachable
- Verify that users with empty or partial data still receive a useful guided next step

## Done Criteria
- Gym dashboard prioritizes today’s workout context above informational cards
- The main training action is obvious and fast to reach on mobile
- Secondary data no longer competes equally with the primary flow
- Existing workout and dashboard behavior remains stable
