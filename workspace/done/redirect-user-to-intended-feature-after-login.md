# Feature: redirect-user-to-intended-feature-after-login

## Goal
Ensure login has a visible outcome by redirecting the user to the protected feature that triggered authentication, instead of landing on a generic public route.

## Scope
- Frontend: routing, auth flow, navigation state
- Backend: (optional) no changes unless needed
- Includes:
  - Post-login redirect to intended route
  - Visual confirmation of successful login
- Does NOT include:
  - Changes to authentication mechanism (JWT, etc.)
  - New features

## Requirements
- When user tries to access a protected feature:
  - Store intended route (e.g., `/musculacao`, `/analytics`)
- After successful login:
  - Redirect user to the stored route
- If no intended route:
  - Redirect to default (e.g., dashboard/home)
- UX:
  - User must clearly perceive login success
  - Avoid landing on unrelated public pages
- State:
  - Intended route must persist through login flow
- Edge cases:
  - Direct login (no previous route) → fallback redirect
  - Refresh during login flow → still redirect correctly
  - Invalid/expired session → handle gracefully

## Constraints
- Do NOT break existing auth flow
- Do NOT expose sensitive data
- Keep logic centralized
- Follow existing routing patterns

## Implementation Notes
- Where:
  - Frontend auth context/store
  - Routing layer (protected routes)
- How:
  - Before redirecting to login:
    ```js
    localStorage.setItem("redirectAfterLogin", currentPath);
    ```
  - After login success:
    ```js
    const redirect = localStorage.getItem("redirectAfterLogin") || "/";
    navigate(redirect);
    localStorage.removeItem("redirectAfterLogin");
    ```
- Alternative:
  - Use router state instead of localStorage (preferred if available)
- Important:
  - Do not hardcode redirect routes
  - Ensure consistent behavior across all protected routes
  - Keep UX smooth (no flicker or double redirect)

## Validation
- Try accessing protected route while logged out:
  - Redirects to login
- After login:
  - User is redirected back to intended feature
- Direct login:
  - Redirects to default page
- UI reflects logged-in state clearly

## Done Criteria
- Login redirects user to intended feature
- No more “nothing changed” feeling after login
- UX is consistent and intuitive
- Works across all protected routes