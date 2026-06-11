# Feature: fix-database-schema-validation-error

## Goal
Fix application startup failure caused by mismatch between JPA entities and database schema, ensuring all required columns (e.g., `elapsed_seconds`) exist and are correctly mapped.

## Scope
- Backend: JPA entities, Hibernate configuration, database schema
- Database: table `pomodoros` alignment with entity model

## Requirements
- Resolve error:
  - `Schema-validation: missing column [elapsed_seconds] in table [pomodoros]`
- Ensure all entity fields are present in database schema
- Verify correct column mapping:
  - `elapsedSeconds` ↔ `elapsed_seconds`
- Ensure data types are compatible between entity and database
- Application must start successfully without schema validation errors
- Maintain compatibility with existing data
- Handle cases:
  - Column missing
  - Column exists with wrong type/name
  - Schema outdated relative to code

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts
- Do NOT lose existing data
- Keep changes incremental and localized
- Follow existing migration strategy (if present)

## Implementation Notes
- Identify entity:
  - Pomodoro entity contains `elapsedSeconds`
- Fix schema using ONE approach:

  Option A (dev only):
  - Set:
    - `spring.jpa.hibernate.ddl-auto=update`

  Option B (recommended):
  - Create migration:
    ```sql
    ALTER TABLE pomodoros ADD COLUMN elapsed_seconds BIGINT;
    ```

- Validate:
  - Column name matches naming strategy
  - Type matches entity field (e.g., Long → BIGINT)
- If using Flyway/Liquibase:
  - Add versioned migration file
- Avoid:
  - Manual DB changes without versioning (in shared environments)

## Validation
- Application starts without errors
- Hibernate validation passes
- Pomodoro creation/read works correctly
- Existing data remains intact

## Done Criteria
- Startup error resolved
- Database schema aligned with entity model
- `elapsed_seconds` column exists and functions correctly
- No regressions or data inconsistencies