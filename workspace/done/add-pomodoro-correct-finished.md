# Feature: track-incomplete-pomodoros-as-partial

## Goal
Ensure that pomodoros that are interrupted or not fully completed are still recorded as valid sessions, capturing the actual elapsed time (even if only seconds) and marking them appropriately.

## Scope
- Affected areas:
  - backend (pomodoro domain)
  - frontend (timer/session handling)
  - database (pomodoro persistence)
- Includes:
  - Recording interrupted/partial pomodoros
  - Storing actual elapsed time
  - Differentiating between completed and partial sessions
- Does NOT include:
  - Changes to analytics logic beyond supporting new data
  - Removal of existing “completed” behavior

## Requirements
- Pomodoro lifecycle:
  - When a session starts → begin tracking time
  - If user interrupts (e.g., changes type, stops early):
    - Session must be saved with elapsed time
    - Mark as PARTIAL or equivalent status
- Completed sessions:
  - Continue to be marked as COMPLETED when full duration is reached
- Data:
  - Store:
    - startTime
    - endTime
    - elapsedTime (derived or stored)
    - status (COMPLETED | PARTIAL)
- Behavior:
  - Even very short sessions (seconds) must be persisted
- UI:
  - Must reflect that partial sessions exist (optional label or distinction)
- Edge cases:
  - Very short sessions (< 1 minute)
  - Rapid start/stop actions
  - Switching pomodoro type mid-session

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Where:
  - Backend:
    - Pomodoro entity (add status if not present)
    - Service logic for start/stop/interruption
  - Frontend:
    - Timer logic (detect interruption)
    - API call on stop/change
- How:
  - On interruption:
    - Calculate elapsed time
    - Persist session with PARTIAL status
  - Ensure idempotency (avoid duplicate saves)
- Reuse:
  - Reuse existing pomodoro creation flow
- Important:
  - Do not discard user activity data
  - Keep distinction clear between completed vs partial
  - Ensure consistency with future analytics

## Validation
- How to test:
  - Start and interrupt a pomodoro → verify persistence
  - Complete a full pomodoro → verify status remains COMPLETED
  - Test very short sessions
- Expected behavior:
  - All sessions are recorded accurately
  - Status reflects real user behavior
- Regression:
  - Existing completed pomodoro flow must remain intact

## Done Criteria
- Interrupted pomodoros are saved with correct elapsed time
- Status correctly differentiates COMPLETED vs PARTIAL
- No session data is lost
- System remains stable and consistent