# Feature: 1. reliable-pomodoro-completion-transition

## Goal
Ensure a pomodoro that reaches its planned duration is always persisted as completed before the UI transitions into a break or idle state. The expected outcome is that users can trust that a finished focus block will never be lost because of a rapid mode switch or timing edge case.

## Scope
- Frontend timer state management in the pomodoro feature
- Backend finish-session flow only if a minimal safeguard is required
- Includes explicit handling of the completion boundary and transition timing
- Includes user-facing feedback that completion is being saved
- Does NOT include a full timer redesign

## Requirements
- When a pomodoro reaches its full planned duration, the session must be finalized as `COMPLETED`
- If the user switches to a break immediately after the timer reaches zero, completion must still win over partial persistence
- The UI must not silently reset or change mode before the completion save path is resolved
- The timer must expose a clear temporary state while the finalization is being processed
- The system must remain idempotent if finish is triggered more than once for the same session
- Edge case: rapid interactions around the final second must not downgrade a completed pomodoro to `PARTIAL`

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Start in the frontend timer module where running state, mode switching, and persistence are coordinated
- Reuse the existing start/finish persistence services rather than introducing parallel save paths
- Keep a single source of truth for the active session outcome during transition
- If needed, add a small guard in the persistence or backend finish flow to preserve completed status when the planned duration was already reached
- Avoid duplication between manual stop, auto-complete, and mode-switch handling

## Validation
- Verify that a full pomodoro saved at the boundary appears as `COMPLETED` in history
- Verify that switching to short or long break immediately after the end still preserves completion
- Verify that partial stops before the planned duration continue to be stored as `PARTIAL`
- Regression expectation: existing history, analytics, and completed-today counts continue to work without behavioral drift

## Done Criteria
- A fully elapsed pomodoro is never recorded as partial because of a transition race
- The user receives clear feedback that the completed session was saved
- Completion state remains correct in timer feedback, history, and daily count
