# Feature: goals-and-milestones

## Goal
Expose a real goals system so users can track progress against explicit outcomes instead of only logging activity. The expected outcome is a clearer connection between recorded data and user motivation across training, body composition, and consistency targets.

## Scope
- Affects gym dashboard presentation, goals management UI, repository usage, and backend persistence when enabled
- Includes goal creation, status management, milestone visibility, and progress tracking
- Includes support for target rules and deadlines
- Does NOT include team goals, coaching workflows, or external notifications

## Requirements
- Users must be able to create, edit, pause, complete, and review goals
- Goals must support a deadline and a measurable rule or target definition
- Relevant progress indicators must be visible from the dashboard or related feature areas
- Goal status must stay consistent with underlying tracked data when applicable
- Invalid deadlines or malformed goal rules must be handled safely

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement with the existing `Goal` domain model and repository contract
- Reuse dashboard cards or summary patterns already present in gym pages
- Avoid duplicating progress calculation logic between list and detail views
- Keep the first iteration focused on a small number of practical goal types

## Validation
- Verify that goals can be created, updated, persisted, and reflected in UI progress states
- Expected behavior is that users can see active goals and whether they are on track
- Regression expectation is that gym tracking remains usable even if no goals are configured

## Done Criteria
- Users can manage goals through a complete lifecycle
- Goal progress is visible and tied to relevant tracked data where appropriate
