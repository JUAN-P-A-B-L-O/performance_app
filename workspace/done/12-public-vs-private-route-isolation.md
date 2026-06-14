# Feature: public-vs-private-route-isolation

## Goal
Separate public authentication screens from authenticated product shells so signup and login do not inherit navigation, layout behavior, or side effects meant for logged-in flows. This reduces accidental protected requests and makes auth UX more predictable.

## Scope
- frontend routing and layout composition
- auth pages and authenticated product shells
- navigation behavior around login, signup, and pending verification
- Includes:
- explicit distinction between public and private route trees
- dedicated shell behavior for unauthenticated auth flows
- prevention of authenticated-only navigation controls on public pages
- Does NOT include:
- backend auth rule changes beyond what is needed to support route separation
- redesign of unrelated feature internals

## Requirements
- Login and signup pages must render in a public-safe shell with no authenticated-product assumptions
- Authenticated product areas must remain behind protected routing
- Public pages must not expose navigation that leads users into broken protected flows
- Pending-verification states must remain reachable without loading authenticated-only app regions
- Route transitions between public and private areas must be explicit and stable
- Direct URL access to either public or private pages must behave predictably

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in frontend router structure, shared layout components, and auth-related route wrappers
- Reuse existing `ProtectedRoute`, `AppShell`, and auth context where possible
- Avoid duplicating shell logic by creating clear public and private composition boundaries
- Keep pending-verification and login/signup flows outside authenticated navigation concerns
- Ensure route hierarchy does not trigger product-level side effects for public screens

## Validation
- Verify that `/login` and `/signup` render without authenticated-product navigation assumptions
- Verify that public auth screens do not trigger protected route fetches during normal use
- Verify that authenticated routes still require valid session state
- Verify direct navigation, reloads, and back navigation across public/private boundaries

## Done Criteria
- Public auth pages are isolated from private product shells
- Signup and login no longer inherit authenticated-only UI or side effects
- Protected areas remain stable and explicit
- Route behavior is clearer and less error-prone
