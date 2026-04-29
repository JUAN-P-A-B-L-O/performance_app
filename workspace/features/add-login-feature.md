# Feature: login-and-user-data-association

## Goal
Introduce a secure login system that enables user-specific features (e.g., reports and pomodoro groups) while allowing anonymous usage with data stored locally. Ensure that only authenticated user data is persisted in the backend and properly associated with the user.

## Scope
- Affected areas:
  - frontend
  - backend (auth + user domain + pomodoro domain)
  - persistence layer
- Includes:
  - Authentication flow (login/logout)
  - Local (anonymous) vs authenticated data separation
  - Association of pomodoros and groups to authenticated users
  - Secure handling of credentials and tokens
- Does NOT include:
  - Full reports feature implementation (only access control preparation)

## Requirements
- Anonymous usage:
  - Users can use the system without login
  - Data (e.g., pomodoros) is stored in localStorage only
  - No backend persistence for anonymous users
- Authenticated usage:
  - Users can log in securely
  - After login:
    - Access to user-specific features (e.g., reports, pomodoro groups)
    - Data is persisted in the backend
    - All pomodoros must be associated with the authenticated user
- Data behavior:
  - Only pomodoros created while logged in are stored in the database
  - Anonymous data must NOT be automatically persisted unless explicitly designed
- Security:
  - Passwords must be hashed (e.g., bcrypt or equivalent)
  - Authentication must use secure tokens (e.g., JWT)
  - Tokens must be stored securely (avoid unsafe storage patterns)
  - Protected routes must require authentication
- Edge cases:
  - User logs in after using anonymously → define clear behavior (e.g., ignore or optionally migrate data)
  - Token expiration and session handling
  - Invalid credentials and error feedback

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Where:
  - Backend:
    - Auth module (login endpoint, token generation)
    - User entity and relation to pomodoro/group entities
  - Frontend:
    - Auth state (context/store)
    - Conditional behavior based on authentication
- How:
  - Add userId reference to pomodoro and group entities
  - Ensure backend filters all data by authenticated user
  - Separate services:
    - LocalStorage service (anonymous)
    - API service (authenticated)
- Security best practices:
  - Never store raw passwords
  - Validate and sanitize inputs
  - Use HTTPS in production
  - Implement proper error handling without leaking sensitive info
- Important:
  - Keep clear separation between anonymous and authenticated flows
  - Avoid tight coupling between auth logic and business logic

## Validation
- How to test:
  - Use system without login → verify data is stored only locally
  - Login and create pomodoros → verify persistence in backend
  - Ensure user A cannot access user B data
- Expected behavior:
  - Seamless experience between anonymous and logged usage
  - Secure authentication and data isolation
- Regression:
  - Existing anonymous functionality must continue working

## Done Criteria
- Login/logout flow implemented securely
- Pomodoros and groups are persisted only for authenticated users
- Data is correctly associated with the logged-in user
- Anonymous usage remains fully functional with localStorage
- No security vulnerabilities in handling credentials or tokens