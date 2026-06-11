# Feature: signup-confirmation-ux

## Goal
Redesign the signup experience so users understand that account creation and account activation are separate steps. The app should clearly confirm account creation, instruct the user to verify their email, and support resend or recovery actions without confusion.

## Scope
- frontend signup page and post-signup flow
- frontend auth messaging and feedback states
- verification-pending screens or confirmation states
- Includes:
- post-signup success state without automatic login
- clear messaging about email verification and next steps
- resend confirmation and related error-state handling
- Does NOT include:
- visual redesign of unrelated product pages
- advanced onboarding beyond verification-related guidance

## Requirements
- Signup must transition to a verification-pending experience instead of directly entering the app
- The UI must clearly tell the user what was sent, where to check, and what to do next
- Users must be able to request another verification email when appropriate
- The flow must distinguish between invalid input, duplicate email, rate limiting, delivery problems, and pending-verification states
- The experience must remain mobile-friendly and easy to complete with minimal ambiguity
- Edge cases such as returning later, opening signup again, or trying to log in before verification must show coherent guidance

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in signup page, auth service client, route flow, and auth-related UI components
- Reuse existing form validation and auth error mapping where possible
- Avoid embedding backend assumptions directly in page-level conditionals
- Prefer explicit pending-verification UI states over generic success toasts
- Keep resend and follow-up actions aligned with the backend verification lifecycle

## Validation
- Verify that successful signup no longer lands the user inside authenticated product routes
- Verify that the user receives clear next-step guidance after account creation
- Verify that resend and pending-verification states behave consistently on repeated attempts
- Verify that signup-related errors remain understandable and actionable

## Done Criteria
- Signup ends in a clear verification-pending experience
- Users are guided toward checking and confirming their email
- Resend and recovery actions are available and coherent
- The frontend no longer assumes signup equals authenticated session
