# Feature: fix-hibernate-schema-validation-missing-column

## Goal
Resolve application startup failure caused by Hibernate schema validation error due to missing column `elapsed_seconds` in table `pomodoros`.

## Scope
- Backend: JPA entities, Hibernate config
- Database: schema alignment for `pomodoros` table

## Requirements
- Fix error:
  - `Schema-validation: missing column [elapsed_seconds] in table [pomodoros]`
- Ensure:
  - Entity field `elapsedSeconds` is correctly mapped to DB
  - Column `elapsed_seconds` exists in database
- Validate:
  - Column name follows naming strategy
  - Column type matches entity (e.g., Long → BIGINT)
- Application must:
  - Start successfully
  - Pass Hibernate validation
- Handle cases:
  - Column missing
  - Column exists with wrong name/type
  - Schema outdated vs code

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts
- Do NOT lose existing data
- Keep changes incremental and localized
- Follow existing migration strategy

## Implementation Notes
- Identify:
  - Pomodoro entity → field `elapsedSeconds`
- Fix using ONE approach:

  Option A (quick/dev only):
  - Set:
    - `spring.jpa.hibernate.ddl-auto=update`

  Option B (recommended/prod):
  - Create migration:
    ```sql
    ALTER TABLE pomodoros ADD COLUMN elapsed_seconds BIGINT;
    ```

- Verify:
  - Naming strategy (snake_case vs camelCase)
  - Correct annotations (e.g., `@Column(name = "elapsed_seconds")`)
- If using Flyway/Liquibase:
  - Add versioned migration script
- Avoid:
  - Manual DB fixes without versioning (in shared/prod environments)

## Validation
- Start application → no errors
- Hibernate validation passes
- Create/read pomodoros → works correctly
- Existing data remains intact

## Done Criteria
- Application boots successfully
- Schema matches entity model
- Column `elapsed_seconds` exists and is usable
- No regressions or data inconsistencies