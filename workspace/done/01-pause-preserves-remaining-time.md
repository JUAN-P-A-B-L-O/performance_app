# Feature: 1. pause-preserves-remaining-time

## Goal
Ensure that pausing a pomodoro freezes the remaining time instead of resetting the timer, especially in anonymous mode. The expected outcome is that users can pause and resume confidently without losing the current session state or feeling that pause behaves like stop.

## Scope
- Frontend pomodoro timer state and interaction flow
- Anonymous pomodoro persistence behavior and any shared timer session primitives
- Includes pause and resume semantics for an active timer
- Includes preserving remaining time across the paused state
- Does NOT include redesigning long-term session recovery after page reload

## Requirements
- When the user pauses an active timer, the remaining time must be preserved exactly
- When the user resumes a paused timer, countdown must continue from the preserved remaining time
- Pause must not silently finalize the session as completed or partial unless that is part of an explicit rule shared by the whole feature set
- Anonymous mode must behave the same way as authenticated mode from the user perspective
- The UI must clearly distinguish paused state from idle or reset state
- Edge case: repeated quick pause/resume interactions must not duplicate session actions or drift the remaining time

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement primarily in the frontend timer feature and the pomodoro persistence service used by anonymous mode
- Reuse the current active-session state rather than creating a second parallel state model for paused timers
- Avoid duplicating logic between authenticated and anonymous flows where a shared abstraction can be used
- Keep pause semantics explicit so reset, pause, finish, and switch-mode actions are not conflated
- If persistence needs to track pause metadata, keep it minimal and aligned with existing session structures

## Validation
- Verify that pausing while logged out preserves the exact remaining time
- Verify that resuming continues from the paused value instead of restarting the timer
- Verify that authenticated and anonymous flows behave consistently from the UI perspective
- Regression expectation: start, finish, history, and analytics continue to work without unexpected session duplication

## Done Criteria
- Pausing no longer resets the timer in anonymous mode
- Resume reliably continues from the preserved remaining time
- Users can distinguish pause behavior from stop or reset behavior
