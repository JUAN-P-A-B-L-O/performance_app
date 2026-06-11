# Feature: verified-login-and-session-recovery

## Goal
Ensure login, refresh, and auth hydration only establish usable sessions for verified accounts, while still guiding pending users toward completion. This makes the app’s session behavior consistent and prevents broken half-authenticated states.

## Scope
- backend login and refresh rules
- frontend auth provider, auth bootstrap, and protected-route handling
- login UX and pending-account messaging
- Includes:
- verified-only session issuance rules
- pending-verification login feedback and recovery guidance
- consistent session hydration and refresh behavior aligned with verification state
- Does NOT include:
- unrelated authorization roles or permissions
- cross-device session management beyond current refresh flow

## Requirements
- Login must reject or redirect pending accounts according to the chosen verification policy
- Refresh must not restore sessions for accounts that are no longer eligible to authenticate
- Frontend hydration must recover cleanly from expired, invalid, or no-longer-allowed sessions
- Pending users must receive clear instructions instead of generic credential errors
- Protected routes must remain stable when auth bootstrap resolves asynchronously
- Edge cases such as expired refresh token, revoked session assumptions, or stale local storage must not leave the app in a broken state

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in auth backend services, auth frontend service, auth provider, and route guards
- Reuse the existing refresh and storage mechanisms where they still fit the verified-only model
- Centralize pending-account handling so it is not reimplemented in every page
- Avoid inconsistent frontend assumptions about what a stored token guarantees
- Keep session cleanup deterministic when verification-related auth fails

## Validation
- Verify that verified users can log in, refresh, and hydrate sessions normally
- Verify that pending users are blocked from entering authenticated routes with clear guidance
- Verify that stale or invalid auth storage is cleaned up safely
- Verify that route guards and bootstrap do not flicker into broken states during auth resolution

## Done Criteria
- Only verified accounts can establish durable authenticated sessions
- Pending accounts receive coherent recovery or verification guidance
- Refresh and hydration are aligned with verification policy
- Auth bootstrap remains stable across reloads and expired-session scenarios
