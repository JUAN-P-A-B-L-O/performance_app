# Feature: show-all-features-with-auth-locked-state

## Goal
Ensure all features (including musculação) are visible to non-authenticated users, while clearly indicating which ones require authentication through a disabled/opaque UI state.

## Scope
- Frontend: navigation, feature sections (musculação, etc.), UI/UX states
- Includes:
  - Visibility of all features regardless of auth state
  - Visual indication for locked features
- Does NOT include:
  - Backend changes
  - Changing access control rules

## Requirements
- Visibility:
  - All feature sections must be visible even when user is not logged in
  - Musculação section must appear for anonymous users
- Access behavior:
  - Features requiring authentication must:
    - Appear visually disabled (opacity, blur, or lock icon)
    - Prevent interaction (click → redirect to login or show message)
- UX:
  - Clearly communicate that feature requires login
  - Provide easy path to login (e.g., button or modal)
- Consistency:
  - Same pattern must be applied across all protected features
- Edge cases:
  - Logged-in user → features fully enabled
  - Logout → features return to disabled state
  - Partial rendering issues (feature not appearing at all)

## Constraints
- Do NOT hide features based on auth state
- Do NOT bypass backend authorization
- Keep changes minimal and localized
- Follow existing UI/component patterns

## Implementation Notes
- Root cause:
  - Feature rendering likely tied to auth condition (e.g., `if (isLoggedIn)`)
- Fix:
  - Always render feature
  - Control only interaction/visual state

- Example:
  ```jsx
  <FeatureCard disabled={!isAuthenticated}>
    Musculação
  </FeatureCard>