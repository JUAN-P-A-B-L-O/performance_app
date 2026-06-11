# Feature: prevent-silent-session-loss-and-expose-auth-state

## Goal
Stop silent session loss after protected API calls and make authentication failures clearly visible to the user, ensuring data persistence works reliably and auth state is transparent.

## Scope
- Frontend: auth state, API layer, error handling, UI feedback
- Backend: token validation, error responses (optional adjustments)
- Includes:
  - Detecting and handling expired/invalid tokens
  - Preventing silent failures in protected requests
  - Making auth loss visible to user
- Does NOT include:
  - New auth mechanisms (refresh tokens optional future)
  - Changes to core business logic

## Requirements
- Auth behavior:
  - Protected API calls must fail explicitly (e.g., 401/403)
  - Frontend must detect auth failure consistently
- Frontend must:
  - Intercept API responses (e.g., axios interceptor)
  - On 401/403:
    - Clear auth state
    - Notify user (e.g., "Session expired")
    - Redirect to login if needed
- Persistence:
  - Ensure token is:
    - Stored correctly (localStorage or equivalent)
    - Sent in ALL protected requests
- UX:
  - User must clearly know when session is lost
  - Avoid silent failures where actions appear to succeed but don’t persist
- Edge cases:
  - Token expires mid-session
  - First protected call fails silently
  - Token missing or malformed
  - Multiple simultaneous failed requests

## Constraints
- Do NOT break existing auth flow
- Do NOT expose sensitive data
- Keep changes centralized (API/auth layer)
- Follow existing architecture patterns

## Implementation Notes
- Frontend:
  - Add global API interceptor:
    ```js
    api.interceptors.response.use(
      res => res,
      err => {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          showToast("Session expired. Please login again.");
          navigate("/login");
        }
        return Promise.reject(err);
      }
    );
    ```
  - Ensure token is always attached:
    ```js
    Authorization: Bearer <token>
    ```

- Backend:
  - Ensure proper status codes:
    - 401 → unauthenticated
    - 403 → forbidden
  - Avoid returning 200 on auth failure

- Important:
  - Never ignore failed API calls
  - Centralize error handling (do NOT scatter)
  - Ensure UI reacts to auth changes immediately

## Validation
- Login → perform protected action → success
- Expire/remove token → perform action:
  - User is notified
  - Redirect to login
- No more “nothing is saved” behavior
- Auth state remains consistent across app

## Done Criteria
- No silent session loss
- Auth failures are visible to user
- Token handling is consistent
- Protected actions fail clearly and predictably