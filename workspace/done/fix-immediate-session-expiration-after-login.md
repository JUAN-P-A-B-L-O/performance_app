# Feature: fix-immediate-session-expiration-after-login

## Goal
Resolve the issue where the user logs in successfully but is immediately logged out (session expired), ensuring stable authentication persistence across requests.

## Scope
- Backend: authentication, JWT handling, security config
- Frontend: token storage, request headers, auth state
- Includes:
  - Fixing token persistence and reuse
  - Ensuring backend correctly recognizes authenticated requests
- Does NOT include:
  - Adding new auth features (refresh tokens, etc.)
  - Changing business logic

## Requirements
- After login:
  - User must remain authenticated across requests
  - Token must be valid and accepted by backend
- Backend must:
  - Generate valid JWT token
  - Accept token on subsequent requests
  - Not reject valid tokens as expired
- Frontend must:
  - Persist token correctly
  - Send token in ALL protected requests
- System must:
  - Not trigger logout immediately after login
  - Not return 401 for valid token
- Edge cases:
  - Token not being sent
  - Token malformed or missing "Bearer " prefix
  - Token expiration misconfigured (too short or invalid)
  - SecurityContext not being set correctly
  - Backend treating user as anonymous

## Constraints
- Do NOT disable authentication
- Do NOT bypass security checks
- Keep changes centralized and minimal
- Follow existing auth architecture

## Implementation Notes
- Ensure:
  - JWT token is correctly generated (valid expiration time)
  - Token is stored and reused consistently
  - Authorization header is correctly formatted
- Verify:
  - Security filter extracts token and sets authentication
  - No logic clears auth state after login
  - Token expiration is not misconfigured (e.g., already expired)
- Remove:
  - Any duplicated or conflicting auth logic
  - Any code that resets session unexpectedly
- Ensure:
  - Stateless auth works across multiple requests
  - No mismatch between frontend token and backend validation

## Validation
- Login → user stays authenticated
- Multiple requests → all succeed
- No immediate 401 after login
- Refresh page → user remains logged in
- Protected endpoints return 200

## Done Criteria
- User no longer gets logged out immediately
- Token is consistently accepted
- Auth state is stable across requests
- No unexpected session expiration