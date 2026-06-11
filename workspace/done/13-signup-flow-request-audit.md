# Feature: signup-flow-request-audit

## Goal
Audit and correct every network request involved in signup, pending verification, and immediate post-signup UI states so account creation never triggers protected endpoints without a valid session. This addresses the current class of `AUTHENTICATION_REQUIRED` failures that appear during account creation.

## Scope
- frontend signup, login-adjacent verification flows, and auth bootstrap interactions
- protected API consumers that may be triggered near signup
- backend auth/public endpoint expectations where needed for consistency
- Includes:
- mapping of all requests triggered during signup and pending-verification transitions
- identification and removal of accidental protected calls from unauthenticated states
- alignment between public auth flow and API access expectations
- Does NOT include:
- unrelated API performance work
- non-authenticated feature redesign outside the signup path

## Requirements
- Signup must trigger only requests appropriate for an unauthenticated public flow
- Pending-verification UI must not fetch protected resources unless an authenticated session exists
- Any background request triggered after signup must be audited for auth requirements
- Protected requests must fail only in legitimate protected contexts, not as side effects of public signup flow
- The system must make it clear which requests are public and which require auth
- Edge cases such as refresh during signup, repeated submit, and resend flows must not introduce unauthorized background traffic

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement primarily in frontend auth pages, auth provider/bootstrap, shared HTTP behavior, and any adjacent feature hooks
- Reuse existing auth service and HTTP client infrastructure where possible
- Avoid patching symptoms per-page if the root cause is a shared layout or bootstrap side effect
- Document or codify which auth flow states may issue protected requests
- Keep backend changes minimal unless a public endpoint contract is incorrectly guarded

## Validation
- Verify the exact signup flow in browser network tools and confirm no unintended protected requests fire
- Verify resend-verification and pending-verification states remain free of unauthorized protected calls
- Verify legitimate protected requests still require authentication in authenticated flows
- Verify the original `AUTHENTICATION_REQUIRED` symptom no longer appears during normal account creation

## Done Criteria
- Signup and pending-verification flows are free of accidental protected requests
- Network behavior during auth flows is intentional and explainable
- The original unauthorized network error is removed from normal signup usage
- Auth-related request boundaries are easier to reason about
