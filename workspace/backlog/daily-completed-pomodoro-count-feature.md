# Feature: daily-completed-pomodoro-count

## Goal
Provide a reliable count of pomodoros completed “today” for both anonymous and authenticated users, using local storage for anonymous usage and backend aggregation for logged-in users.

## Scope
- Affected areas:
  - frontend
  - backend (pomodoro domain / analytics)
  - storage (localStorage + database)
- Includes:
  - Display of “completed today” count in UI
  - Local calculation for anonymous users
  - Server-side calculation for authenticated users
- Does NOT include:
  - Historical analytics dashboard (handled separately)
  - Migration of anonymous data to backend

## Requirements
- Definition:
  - “Completed” = pomodoro finished successfully (status = COMPLETED)
  - “Today” must respect user timezone
- Anonymous users:
  - Count is calculated from localStorage only
  - Must persist across page reloads
- Authenticated users:
  - Count is calculated from database (filtered by userId and date)
  - Must reflect only pomodoros associated with the logged-in user
- UI behavior:
  - Count must update immediately after completing a pomodoro
  - Must be visible in a prominent place (e.g., dashboard/header)
- Consistency:
  - Same definition of “today” across frontend and backend
- Edge cases:
  - Day change (midnight) → count resets
  - Timezone differences between client and server
  - No pomodoros → show 0 (not empty/null)

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Where:
  - Frontend:
    - Pomodoro state/service
    - LocalStorage handler (anonymous mode)
    - UI component for displaying count
  - Backend:
    - Query or endpoint for daily count (by userId + date range)
- How:
  - Anonymous:
    - Store completed pomodoros with timestamps in localStorage
    - Filter by current date
  - Authenticated:
    - Query database using date range (startOfDay → endOfDay)
    - Index by userId + timestamp for performance
- Reuse:
  - Reuse existing pomodoro completion logic
- Important:
  - Use a single source of truth per mode (local vs backend)
  - Avoid mixing anonymous and authenticated data implicitly
  - Handle timezone explicitly (prefer backend normalization)

## Validation
- How to test:
  - Complete pomodoros and verify count increments
  - Refresh page → verify persistence
  - Switch day → verify reset
  - Login and verify backend-based count
- Expected behavior:
  - Accurate real-time count for both anonymous and logged users
- Regression:
  - Existing pomodoro flows must remain unchanged

## Done Criteria
- “Completed today” count is visible and accurate
- Works for both anonymous (local) and authenticated (backend) users
- Count updates in real time and resets correctly per day
- No inconsistencies between frontend and backend calculations