# Feature: global-authentication-across-application

## Goal
Ensure the login/authentication system is centralized and applied across the entire application, enabling consistent user identity, access control, and data ownership for all modules—not just pomodoro.

## Scope
- Affected areas:
  - backend (auth + all domain modules)
  - frontend (global auth state + routing)
  - security layer (filters/middleware)
- Includes:
  - Centralized authentication mechanism (e.g., JWT-based)
  - Propagation of user identity across all modules
  - Protection of routes and resources based on authentication
- Does NOT include:
  - Introduction of new roles/permissions beyond current needs (unless required)
  - External identity providers (OAuth, SSO)

## Requirements
- Authentication:
  - Login must generate a valid authentication token (e.g., JWT)
  - Token must represent the user identity globally (userId, roles if applicable)
- Backend behavior:
  - All protected endpoints must:
    - Validate authentication token
    - Extract user identity from token
  - All user-owned data must:
    - Be filtered/scoped by authenticated userId
- Frontend behavior:
  - Maintain a global auth state (context/store)
  - Attach token to all authenticated API requests
  - React to auth state (logged vs anonymous) across all pages
- Access control:
  - Anonymous users can access only allowed features
  - Authenticated users gain access to user-specific features (not limited to pomodoro)
- Consistency:
  - Same authentication mechanism must be reused across all modules
- Edge cases:
  - Token expiration → user must be logged out or refreshed
  - Invalid token → deny access safely
  - Logout → clear all auth state and sensitive data

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Where:
  - Backend:
    - Security configuration (filter chain / middleware)
    - Auth module (token service, login endpoint)
    - All domain modules (use userId from context)
  - Frontend:
    - Global auth provider (context/store)
    - API service layer (attach token automatically)
- How:
  - Centralize token validation in a single filter/middleware
  - Avoid duplicating auth logic in controllers/services
  - Ensure all modules rely on the same user context source
- Reuse:
  - Reuse existing JWT/token service and security setup
- Important:
  - Do not couple business logic directly to auth implementation
  - Keep auth as a cross-cutting concern
  - Ensure clear separation between anonymous and authenticated flows

## Validation
- How to test:
  - Login and access multiple modules → verify consistent user context
  - Try accessing protected endpoints without login → denied
  - Logout → verify all modules reflect unauthenticated state
- Expected behavior:
  - Authentication works uniformly across the entire system
  - No module bypasses auth rules
- Regression:
  - Existing pomodoro functionality must continue working

## Done Criteria
- Login applies globally across all modules
- All protected resources require valid authentication
- User identity is consistently available system-wide
- No duplicated or inconsistent auth logic