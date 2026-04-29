# Feature: debug-pomodoro-start-500-error

## Goal
Identify and fix the root cause of the 500 Internal Server Error when starting a pomodoro session (`POST /pomodoros/start`) for authenticated users, ensuring the session is correctly created and persisted.

## Scope
- Affected areas:
  - backend (pomodoro module, auth integration, exception handling)
  - frontend (API call + error handling)
- Includes:
  - Root cause analysis of the 500 error
  - Fix in backend logic and/or request handling
  - Validation of authenticated flow
- Does NOT include:
  - New pomodoro features
  - Refactoring unrelated modules

## Requirements
- The system must:
  - Successfully handle `POST /pomodoros/start` for authenticated users
  - Create and persist a pomodoro linked to the user
- Investigate:
  - Backend logs (stacktrace of the 500 error)
  - Controller → Service → Repository flow
  - Authentication context (userId extraction from token)
- Validate:
  - Request payload (if any) is correct
  - Required fields are present
  - Entity mappings and relationships (e.g., userId in pomodoro)
- Error handling:
  - Replace generic 500 with meaningful controlled errors when applicable
- Edge cases:
  - Missing/invalid token
  - Null userId from security context
  - Database constraint violations
  - Incorrect DTO → entity mapping

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Where:
  - Controller: `/pomodoros/start`
  - Service: pomodoro creation logic
  - Security: JWT filter / user context extraction
  - Repository: persistence layer
- How:
  - Step 1: Reproduce the error and capture full stacktrace
  - Step 2: Identify failure point (e.g., NullPointerException, constraint issue)
  - Step 3: Verify userId is correctly extracted from token
  - Step 4: Ensure pomodoro entity includes valid user reference
  - Step 5: Validate database constraints (non-null, foreign keys)
  - Step 6: Add defensive checks and proper exception handling
- Reuse:
  - Reuse existing auth/user context logic
- Important:
  - Avoid silent failures—log meaningful errors
  - Ensure transactional consistency
  - Do not mix anonymous and authenticated flows

## Validation
- How to test:
  - Call `POST /pomodoros/start` with valid token → success (200/201)
  - Call without token → unauthorized (401/403)
  - Check database → pomodoro linked to correct user
- Expected behavior:
  - No 500 error
  - Pomodoro session starts and is persisted correctly
- Regression:
  - Existing anonymous/local pomodoro flow must remain unaffected

## Done Criteria
- Root cause of 500 error identified and fixed
- Endpoint `/pomodoros/start` works for authenticated users
- Proper error handling implemented
- Pomodoros are correctly associated with the logged-in user