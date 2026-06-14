# Feature: 4. consistent-anonymous-timer-persistence

## Goal
Make the anonymous pomodoro flow behave consistently with the authenticated flow across start, pause, resume, finish, and transition events. The expected outcome is that being logged out no longer causes special-case timer bugs such as resets, lost state, or progress divergence.

## Scope
- Frontend local pomodoro persistence for anonymous users
- Shared pomodoro timer orchestration used by both anonymous and authenticated modes
- Includes alignment of state transitions between persistence modes
- Includes consistency of stored session metadata needed for timer behavior
- Does NOT include account migration or cross-device synchronization changes

## Requirements
- Anonymous mode must preserve the same user-visible timer semantics as authenticated mode for start, pause, resume, finish, and switch-mode actions
- Anonymous persistence must store enough state to avoid resets or incorrect outcome derivation during normal use
- Partial and completed outcomes must be computed consistently across both persistence modes
- Goal or progress updates must not diverge simply because the user is logged out
- The system must tolerate incomplete or stale local anonymous session data without crashing or duplicating records
- Edge case: toggling quickly between actions while anonymous must not corrupt the locally stored active session state

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Focus implementation in the pomodoro persistence service and shared timer feature modules
- Reuse existing session DTOs and local storage structures where possible instead of creating a second anonymous-only model
- Normalize anonymous and authenticated state transitions through shared helper functions when feasible
- Avoid duplication of elapsed-time and status derivation rules across persistence modes
- Keep local persistence cleanup robust so stale anonymous entries do not poison new sessions

## Validation
- Verify that anonymous mode matches authenticated behavior for start, pause, resume, finish, and switch-to-break interactions
- Verify that anonymous sessions persist and recover normal in-session behavior without unexpected resets
- Verify that partial, completed, and progress-related outcomes are the same across modes for equivalent user actions
- Regression expectation: existing anonymous history and migrated data remain readable and stable

## Done Criteria
- Anonymous timer behavior is functionally consistent with authenticated timer behavior
- Logging out no longer introduces timer-specific resets or counting anomalies
- Shared pomodoro rules are enforced regardless of persistence mode
