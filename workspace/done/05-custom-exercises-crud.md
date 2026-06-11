# Feature: custom-exercises-crud

## Goal
Allow users to maintain their own exercise library entries when the default library is not enough. The expected outcome is a flexible system that supports personal variations, custom equipment setups, and user-specific exercise definitions.

## Scope
- Affects the exercise library, exercise detail flows, repository layer, and backend persistence if available
- Includes create, edit, and delete support for user-defined exercises
- Includes metadata such as muscles, category, equipment, cues, variations, and optional media links
- Does NOT include video hosting or AI-based exercise generation

## Requirements
- Users must be able to create custom exercises
- Users must be able to edit and delete exercises they own
- Custom exercises must appear in search, filters, program building, and workout logging
- The system must distinguish clearly between built-in and user-created exercises
- Invalid custom exercise definitions must be rejected safely

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement using the existing exercise domain type and repository contract
- Reuse current exercise filtering and detail presentation components where possible
- Avoid duplicating exercise form logic across create and edit screens
- Preserve compatibility with current library views and seeded exercises

## Validation
- Verify that custom exercises can be created, edited, searched, selected in programs, and used in workouts
- Expected behavior is that the exercise library supports both built-in and user-managed records
- Regression expectation is that existing exercise browsing behavior remains intact

## Done Criteria
- Users can fully manage custom exercise entries
- Custom exercises integrate cleanly with the rest of the gym workflow
