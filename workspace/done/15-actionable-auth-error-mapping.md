# Feature: actionable-auth-error-mapping

## Goal
Standardize authentication error handling so backend auth responses map to clear frontend states and recovery actions instead of opaque network failures. This turns errors like `AUTHENTICATION_REQUIRED` into understandable product behavior.

## Scope
- backend auth and protected-resource error responses
- frontend auth error mapping, UI messaging, and state transitions
- shared HTTP/auth handling behavior
- Includes:
- consistent interpretation of auth-related error codes
- user-facing recovery paths for common auth failures
- reduction of raw low-context auth errors in normal UX
- Does NOT include:
- broad observability or telemetry work beyond error mapping concerns
- unrelated domain error redesign outside auth-sensitive flows

## Requirements
- Common auth errors such as authentication required, pending verification, invalid credentials, invalid token, and rate limit must map to distinct frontend outcomes
- The frontend must react with the correct next action, such as redirect, pending-verification state, login prompt, or retry guidance
- Backend error payloads used in auth-sensitive flows must remain consistent enough for reliable mapping
- Protected-resource failures encountered from public contexts must produce user-appropriate fallback behavior
- Raw network error messaging must be minimized in expected auth edge cases
- Edge cases such as stale session, expired refresh token, and unauthorized background request must not produce ambiguous UI states

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in frontend auth service, shared HTTP client, route guards, and backend exception/error response handling where needed
- Reuse existing error codes and auth state machinery where possible
- Avoid scattering ad hoc error interpretation across many pages
- Prefer centralized mapping from backend error codes to frontend auth outcomes
- Keep user messaging clear while preserving enough specificity for correct recovery behavior

## Validation
- Verify that known auth failures map to the intended frontend states and messages
- Verify that `AUTHENTICATION_REQUIRED` no longer appears as a confusing raw failure during expected public flows
- Verify that pending-verification, login-required, and session-expired cases are distinguishable
- Verify that authenticated flows still surface legitimate auth failures correctly

## Done Criteria
- Auth-related backend errors map consistently to frontend recovery behavior
- Users receive clear next steps instead of generic network confusion
- Public-flow auth failures are handled intentionally
- Auth error handling is more centralized and predictable
