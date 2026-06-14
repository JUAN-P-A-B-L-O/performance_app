# Feature: 4. background-accurate-timer-and-end-alerts

## Goal
Improve timer reliability when the browser tab is unfocused and make session completion noticeable without requiring constant visual attention. The expected outcome is that elapsed time stays accurate in background conditions and the end of a focus or break session is hard to miss.

## Scope
- Frontend timer calculation and browser lifecycle handling
- Frontend notification or alert mechanisms supported by the current app shell
- Includes wall-clock-based timer reconciliation while backgrounded
- Includes end-of-session notification feedback
- Does NOT include native mobile push notifications

## Requirements
- The timer must derive effective remaining time from timestamps, not only from interval ticks
- Background tab throttling must not cause large drift in the displayed or persisted elapsed time
- When a session ends, the app must provide a clear alert mechanism such as browser notification, sound, or prominent in-app signal
- The alert behavior must degrade safely if notification permission is unavailable
- The end alert must work for both pomodoro and break modes if the product keeps all modes user-visible
- Edge case: re-entering the tab after the session end must immediately reconcile the timer and trigger the expected completion state

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in the frontend timer feature using existing session start timestamps as the reference point
- Reuse current completion callbacks and persistence logic; do not fork a separate finish path for background cases
- Centralize end-alert triggering so auto-complete and recovered-complete share the same signal
- Avoid relying on exact one-second intervals as the source of truth
- Keep permission prompts contextual and non-blocking

## Validation
- Verify that leaving the tab open in background for several minutes does not desynchronize timer completion
- Verify that returning after a session should have ended immediately shows the correct completed state
- Verify that alert behavior is sensible with and without notification permission
- Regression expectation: visible foreground timer behavior remains stable and persistence semantics remain unchanged

## Done Criteria
- Timer completion remains accurate even with browser background throttling
- Users receive a reliable end-of-session signal
- Background behavior no longer causes misleading remaining time or inconsistent completion persistence
