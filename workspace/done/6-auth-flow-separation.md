# Feature: auth-flow-separation

## Goal
Separate signup, email verification, login, token refresh, and authenticated session handling into explicit stages. This removes the current fragile behavior where account creation immediately creates an authenticated session before the account is proven valid.

## Scope
- backend auth module and user lifecycle rules
- frontend signup, login, and auth bootstrap flows
- API contract behavior for auth endpoints where strictly needed
- Includes:
- explicit distinction between account creation and account activation
- explicit auth states such as pending verification, verified, and authenticated
- removal of implicit signup-to-login coupling
- Does NOT include:
- password reset flow unless required by implementation dependencies
- third-party identity providers

## Requirements
- Signup must create an account in a non-authenticated pending-verification state
- Signup must no longer return an authenticated session by default
- Login must only succeed for eligible accounts according to verification rules
- Refresh must remain valid only for already authenticated verified users
- Frontend auth state must distinguish between unauthenticated, pending verification, and authenticated flows
- Existing authenticated usage must remain functional for already valid users

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in backend auth service, auth controller, frontend auth service, and auth provider layers
- Reuse existing token and auth context infrastructure where possible
- Avoid mixing account-creation concerns with session-issuance concerns
- Centralize auth-state transitions so controllers and UI do not duplicate lifecycle logic
- Keep migration impact explicit for existing accounts created before verification support

## Validation
- Verify that signup creates an account without creating a logged-in session
- Verify that login still works for valid accounts and is blocked correctly for pending ones
- Verify that refresh and auth hydration continue working for verified authenticated users
- Verify that legacy authenticated flows do not regress unexpectedly

## Done Criteria
- Signup, verification, login, and refresh are separate and coherent flows
- New accounts are no longer auto-authenticated on creation
- Frontend and backend share consistent auth lifecycle expectations
- Existing verified-user session behavior remains stable
