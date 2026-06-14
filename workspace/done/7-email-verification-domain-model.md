# Feature: email-verification-domain-model

## Goal
Introduce a proper domain model for account verification so the system can reliably manage pending accounts, confirmation tokens, expiration, and resend rules. This provides the foundation for trustworthy account activation without spreading ad hoc checks across the app.

## Scope
- backend user domain and persistence model
- auth service and verification logic
- database schema and migration layer
- Includes:
- account verification status on users or related verification aggregate
- verification token generation, storage, expiration, and consumption
- resend eligibility and invalidation rules
- Does NOT include:
- email template branding beyond what is needed for working delivery
- unrelated profile management changes

## Requirements
- A newly created account must have a persisted pending-verification state
- The system must issue a verification token with a defined lifetime
- Verification must mark the account as verified and invalidate the token safely
- Reuse or resend behavior must be clearly defined for expired or already-consumed tokens
- Login policy must be able to query verification state without duplicating logic
- Edge cases such as repeated clicks, expired links, and already-verified accounts must be handled safely and predictably

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in user domain, auth application services, persistence entities, repositories, and migrations
- Reuse existing user identity model where possible, but keep verification concerns explicit
- Prefer a clear dedicated verification model over scattered boolean checks if that improves maintainability
- Avoid leaking token persistence details into controller or frontend layers
- Ensure existing users can be migrated to a sensible verified baseline if needed

## Validation
- Verify that newly created accounts persist a pending-verification state
- Verify that verification tokens expire and cannot be reused after consumption
- Verify that account verification updates the domain state correctly
- Verify that already-verified and expired-token scenarios return stable, understandable results

## Done Criteria
- Verification state is modeled explicitly in the backend
- Token issuance and consumption rules are reliable and testable
- Auth decisions can depend on verification state without fragile controller logic
- Schema and persistence support the new lifecycle correctly
