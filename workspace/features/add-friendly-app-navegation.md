# Feature: fix-authentication-required-on-pomodoro-start

## Goal
Fix the issue where authenticated users receive `"AUTHENTICATION_REQUIRED"` when calling `POST /pomodoros/start`, ensuring the request is properly authenticated and recognized by the backend.

## Scope
- Affected areas:
  - frontend (API/auth integration)
  - backend (security + pomodoro endpoint)
- Includes:
  - Debugging auth flow (token generation → request → validation)
  - Fixing token propagation and backend recognition
- Does NOT include:
  - New auth features
  - Changes to business rules

## Requirements
- Authenticated requests must:
  - Include valid token (e.g., `Authorization: Bearer <token>`)
  - Be correctly parsed by backend security layer
- Backend must:
  - Recognize authenticated user from token
  - Allow access to protected endpoint `/pomodoros/start`
- Ensure:
  - Security filter correctly sets authentication context
  - Endpoint is not incorrectly blocked by config
- Edge cases:
  - Missing/expired token
  - Incorrect header format
  - Token not attached by frontend

## Constraints
- Do NOT break existing behavior
- Keep changes minimal and localized
- Follow current auth architecture

## Implementation Notes
- Check:
  - Frontend API service → is token being sent?
  - Request headers → `Authorization` present and correct
  - Backend filter (JWT) → is authentication being set?
  - SecurityConfig → is endpoint protected correctly?
- Common fixes:
  - Attach token globally (interceptor)
  - Fix header format (`Bearer ` prefix)
  - Ensure filter runs before security checks
- Important:
  - Do not bypass security
  - Keep auth centralized

## Validation
- Test:
  - Logged-in user → `POST /pomodoros/start` succeeds
  - No token → 401/403
- Expected:
  - No `"AUTHENTICATION_REQUIRED"` for valid sessions

## Done Criteria
- Endpoint works for authenticated users
- Token is consistently recognized
- No regression in auth flow