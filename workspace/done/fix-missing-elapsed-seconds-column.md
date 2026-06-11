# Feature: fix-missing-elapsed-seconds-column

## Goal
Resolve the startup failure caused by Hibernate schema validation due to the missing `elapsed_seconds` column in the `pomodoros` table, ensuring database and entity alignment.

## Scope
- Backend: JPA entity (Pomodoro), Hibernate config
- Database: `pomodoros` table schema

## Requirements
- Fix error:
  - `Schema-validation: missing column [elapsed_seconds] in table [pomodoros]`
- Ensure:
  - Entity field `elapsedSeconds` exists and is correctly mapped
  - Database contains column `elapsed_seconds`
- Validate:
  - Column name matches naming strategy (snake_case)
  - Column type matches entity (e.g., Long → BIGINT)
- Application must:
  - Start without errors
  - Pass Hibernate validation (`ddl-auto=validate` if used)
- Handle:
  - Existing DB without column
  - Column mismatch (name/type)

## Constraints
- Do NOT break existing behavior
- Do NOT lose existing data
- Do NOT change API contracts
- Keep changes incremental and localized

## Implementation Notes
- Root cause:
  - Entity evolved (added `elapsedSeconds`)
  - Database schema not updated

- Fix using ONE approach:

  Option A (quick/dev only):
  - Set:
    - `spring.jpa.hibernate.ddl-auto=update`

  Option B (recommended):
  - Create migration:
    ```sql
    ALTER TABLE pomodoros ADD COLUMN elapsed_seconds BIGINT;
    ```

- Verify entity:
  ```java
  @Column(name = "elapsed_seconds")
  private Long elapsedSeconds;