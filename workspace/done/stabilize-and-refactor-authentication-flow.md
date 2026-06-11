# Feature: stabilize-and-refactor-authentication-flow

## Goal
Review and stabilize the entire authentication system to eliminate bugs and ensure a reliable login flow, allowing users with valid credentials to consistently authenticate and access all protected features.

## Scope
- Backend: authentication, security config, JWT, user validation
- Frontend: login flow, auth state, token handling, routing
- Includes:
  - Full audit of auth flow (login → token → request → authorization)
  - Fixing inconsistencies and silent failures
  - Ensuring stable login and access to protected features
- Does NOT include:
  - Email verification / account confirmation flows
  - Advanced auth features (refresh tokens, OAuth)

## Requirements
- Login must:
  - Accept valid credentials (email + password)
  - Return a valid authentication token (e.g., JWT)
- After login:
  - User must be considered authenticated across the entire system
  - All protected endpoints must be accessible
- Frontend must:
  - Persist token correctly (localStorage or equivalent)
  - Attach token to ALL protected requests
  - Maintain global auth state
- Backend must:
  - Correctly validate token on each request
  - Extract user identity reliably
  - Allow access to protected endpoints
- UX:
  - Login must produce visible result (redirect or UI update)
  - No silent failures
- Edge cases:
  - Token not being sent
  - Token invalid/expired
  - Auth state lost after first request
  - Backend returning 200 but not authenticating user

## Constraints
- Do NOT introduce unnecessary complexity
- Do NOT change API contracts unless required
- Keep fixes incremental but effective
- Follow existing architecture patterns where possible

## Implementation Notes

### Step 1: Backend audit
- Verify login endpoint:
  - Returns token (JWT)
  - Password is correctly validated (BCrypt)
- Verify JWT filter:
  - Extracts token from `Authorization: Bearer`
  - Sets authentication in SecurityContext
- Verify SecurityConfig:
  - Protected routes require authentication
  - Public routes are correctly defined
- Ensure:
  - No silent fallback to anonymous user

### Step 2: Frontend audit
- On login success:
  ```js
  localStorage.setItem("token", token);