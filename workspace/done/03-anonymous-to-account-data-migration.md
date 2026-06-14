# Feature: anonymous-to-account-data-migration

## Goal
Allow users who start anonymously to keep their locally created data after signing up or logging in. The expected outcome is a smooth transition from anonymous usage to account-based usage without perceived data loss.

## Scope
- Affects frontend persistence flows for pomodoro and gym, plus backend import endpoints if required
- Includes migration or merge of anonymous local data into authenticated user-owned data
- Includes user feedback for import success, conflicts, or partial failures
- Does NOT include cross-account merge between two already authenticated users

## Requirements
- Anonymous pomodoro and gym data must be detected after authentication
- The system must support importing or merging local anonymous data into the authenticated account
- Duplicate records must be avoided during repeated migration attempts
- Users must receive clear feedback about what was migrated
- If migration fails partially, unaffected authenticated data must remain intact

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement around the existing auth transition points and persistence abstractions
- Reuse current anonymous/local storage readers instead of introducing parallel storage logic
- Avoid duplicating migration rules across pomodoro and gym where shared primitives can be used
- Design the import flow to be idempotent whenever possible

## Validation
- Verify that anonymous data remains available after signup/login and is visible in authenticated views
- Expected behavior is that users do not lose groups, sessions, or gym records when moving to an account
- Regression expectation is that fully authenticated users without anonymous data see no behavior change

## Done Criteria
- Anonymous local data can be safely migrated into an authenticated account
- The migration flow is repeat-safe and does not create duplicated records
