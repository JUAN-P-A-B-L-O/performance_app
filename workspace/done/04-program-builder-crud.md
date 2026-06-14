# Feature: program-builder-crud

## Goal
Turn the existing program page into a real workout program builder instead of a read-and-duplicate view. The expected outcome is that users can create, edit, organize, and maintain their own training programs end to end.

## Scope
- Affects frontend gym program pages, domain types, repository methods, and backend support when persistence is available
- Includes create, edit, reorder, archive, and delete flows for workout programs
- Includes editing weeks, days, and exercise prescriptions inside a program
- Does NOT include collaborative editing or public template marketplaces

## Requirements
- Users must be able to create a new program from scratch
- Users must be able to edit weeks, program days, and exercise settings such as sets, reps, rest, and RPE
- Users must be able to duplicate, archive, and delete programs
- The workout player must work with user-created program structures
- Invalid or incomplete program structures must be handled without breaking the page

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in the existing gym program page and repository layer
- Reuse current domain models for programs instead of inventing a parallel shape
- Avoid duplicating editing logic between list, detail, and create flows
- Keep state transitions explicit because nested program editing is error-prone

## Validation
- Verify that a user can create a new program, edit it, save it, reload it, and use it in workout flows
- Expected behavior is a complete program lifecycle managed entirely in product UI
- Regression expectation is that existing seeded programs and duplication still work

## Done Criteria
- Users can manage full workout programs through CRUD flows
- Program data is valid, persistent, and usable by downstream workout features
