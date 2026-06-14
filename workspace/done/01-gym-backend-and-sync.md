# Feature: gym-backend-and-sync

## Goal
Replace the current mock and local-only persistence in the gym module with real backend persistence. The expected outcome is reliable multi-device data sync, durable storage, and a production-ready foundation for all gym features.

## Scope
- Affects frontend gym data access, backend domain modules, persistence, and authenticated user scoping
- Includes backend support for user profile, exercises, programs, workouts, body metrics, nutrition, recovery, and goals
- Includes switching the frontend from mock storage to API-backed repositories
- Does NOT include advanced sharing, social features, or public program catalogs

## Requirements
- Gym data must be persisted on the backend instead of browser-only storage
- All gym records must be scoped to the authenticated user
- The frontend must read and write gym data through API-backed repository implementations
- Existing gym flows must keep working after the repository switch
- If the backend is unavailable, failures must be surfaced clearly without corrupting local state

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in the backend using the same layering approach already used by auth and pomodoro
- Replace usage of the mock repository through the existing gym repository abstraction
- Reuse existing auth context and HTTP client behavior for authenticated requests
- Avoid duplicating data mapping logic across frontend and backend layers

## Validation
- Verify that gym data created in one session is visible after reload and from another device/browser session
- Expected behavior is that all current gym screens continue to function with server-backed persistence
- Regression expectation is that pomodoro and auth flows remain unchanged

## Done Criteria
- The gym module persists and retrieves user data through backend APIs
- The frontend no longer depends on mock-only storage for the main gym experience
