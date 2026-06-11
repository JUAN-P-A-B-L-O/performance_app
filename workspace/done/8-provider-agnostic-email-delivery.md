# Feature: provider-agnostic-email-delivery

## Goal
Add a provider-agnostic email delivery layer so account verification emails can be sent through an initial Brave-compatible provider setup while remaining easy to swap to another provider later. This prevents delivery infrastructure from leaking into auth business logic.

## Scope
- backend notification or email integration layer
- configuration for provider credentials and sender identity
- auth-triggered verification email dispatch
- Includes:
- an email delivery abstraction independent of a specific provider
- an initial provider adapter for the chosen Brave-related delivery path
- a fallback-friendly integration surface prepared for future providers
- Does NOT include:
- a full generic notification platform beyond email verification needs
- inbox management or support messaging flows

## Requirements
- Verification email sending must occur through an abstraction, not directly from auth business logic
- The initial provider integration must be configurable through environment or application properties
- Email payload construction must support verification links and essential metadata
- Provider failures must surface as controlled application errors or retryable outcomes
- The system must be prepared to add another provider without changing verification domain rules
- Edge cases such as transient provider failure and duplicate resend requests must be handled safely

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in a dedicated infrastructure adapter layer behind an application-facing email service interface
- Reuse existing configuration patterns and keep provider-specific code isolated
- Avoid coupling controllers or entities to provider SDK objects
- Keep verification-link generation separate from the transport adapter
- Ensure the initial Brave-oriented setup remains just one adapter among possible future adapters

## Validation
- Verify that signup-triggered verification emails are sent through the abstraction
- Verify that provider configuration can be changed without rewriting auth logic
- Verify that delivery failures produce predictable application behavior
- Verify that resend flows use the same delivery abstraction consistently

## Done Criteria
- Email sending is decoupled from auth domain logic
- The system supports one initial provider and is prepared for others
- Verification messages can be delivered with controlled error handling
- Future provider replacement would require only adapter-level changes
