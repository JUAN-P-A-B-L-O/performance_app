# Feature: 3. active-session-recovery-after-reload

## Goal
Prevent active pomodoro progress from being lost when the page reloads, closes unexpectedly, or is reopened during a running session. The expected outcome is that users can recover or reconcile in-flight work instead of restarting blindly.

## Scope
- Frontend timer persistence and recovery flow
- Anonymous and authenticated timer behavior where applicable
- Includes storing minimal active-session runtime context required for recovery
- Includes reconciliation of recovered sessions into `COMPLETED` or `PARTIAL`
- Does NOT include cross-device live synchronization of running timers

## Requirements
- When a session starts, the app must persist enough metadata to recover the active timer state after reload
- On app reload, the timer must detect an unfinished active session and reconcile it using real elapsed wall-clock time
- If the recovered elapsed time reaches the planned duration, the session must be finalized as `COMPLETED`
- If the recovered elapsed time is below the planned duration, the session must be recoverable or finalizable as `PARTIAL`
- The UI must clearly show that a previous session was recovered and what action was taken
- Edge case: stale recovery data must not create duplicate active sessions or duplicate finish calls

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement primarily in the frontend timer feature and existing pomodoro persistence service
- Reuse existing session identifiers and finish-session endpoints instead of creating shadow records
- Persist only the minimum recovery payload needed, such as session id, mode, planned duration, start time, and persistence mode
- Add cleanup so recovery markers are removed after successful reconciliation
- Keep anonymous and authenticated behavior aligned as much as possible

## Validation
- Verify that reloading during an active pomodoro restores the session correctly
- Verify that reopening after the planned end time finalizes the session as completed
- Verify that reopening before the end preserves the remaining time or offers a safe recovery path
- Regression expectation: normal start, pause, finish, history, and analytics flows continue to work when no recovery is needed

## Done Criteria
- Active sessions can be recovered safely after reload or reopen
- Recovered sessions resolve into the correct final status without duplication
- Users do not silently lose in-progress pomodoro work because of page lifecycle interruptions
