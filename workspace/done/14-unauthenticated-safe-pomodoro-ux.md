# Feature: unauthenticated-safe-pomodoro-ux

## Goal
Make Pomodoro screens that are reachable without login safe for unauthenticated use by preventing protected fetches and providing clear fallback behavior when a feature truly requires authentication. This improves perceived reliability and avoids confusing auth-related network noise.

## Scope
- frontend Pomodoro pages and their data-loading behavior
- public-facing Pomodoro states and feature access rules
- auth-aware fallbacks for protected Pomodoro capabilities
- Includes:
- audit of Pomodoro screens that can render without authentication
- safe fallbacks or deferred actions for protected data dependencies
- clearer UX when a specific Pomodoro action requires login
- Does NOT include:
- full redesign of Pomodoro flows
- unrelated Gym module behavior

## Requirements
- Publicly reachable Pomodoro pages must not fetch protected resources unless the user is authenticated
- Protected Pomodoro actions must communicate login requirement before or instead of failing noisily
- Anonymous usage paths must remain usable where the product intends them to be supported
- Authenticated-only data such as server-backed groups or analytics must be guarded behind explicit session checks
- UI fallbacks must be understandable and not degrade into generic network errors
- Edge cases such as page reload, stale pending verification, and anonymous-to-authenticated transitions must remain coherent

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in Pomodoro pages, persistence/service adapters, and auth-aware UI branching
- Reuse existing anonymous persistence mechanisms and auth context signals
- Avoid duplicating auth checks in many isolated components when a shared gate or selector would suffice
- Prefer explicit capability checks over allowing requests to fail and reacting afterward
- Keep anonymous and authenticated behaviors intentionally defined per screen

## Validation
- Verify publicly reachable Pomodoro pages do not emit unauthorized protected API calls when logged out
- Verify anonymous Pomodoro usage still works where supported
- Verify authenticated Pomodoro features continue to work when a valid session exists
- Verify login-required messaging appears before or instead of raw auth failures

## Done Criteria
- Public Pomodoro UX is safe and coherent for unauthenticated users
- Protected Pomodoro requests are not fired accidentally while logged out
- Anonymous and authenticated Pomodoro behavior is explicitly differentiated
- Users no longer encounter confusing auth-related failures in normal public flows
