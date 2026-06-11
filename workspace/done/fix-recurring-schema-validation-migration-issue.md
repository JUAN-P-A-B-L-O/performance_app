# Feature: fix-recurring-schema-validation-migration-issue

## Goal
Eliminate recurring startup failures caused by Hibernate schema validation errors (e.g., missing `elapsed_seconds` in `pomodoros`) by properly aligning migrations, entities, and database state. :contentReference[oaicite:0]{index=0}

## Scope
- Backend: JPA entities, Hibernate config, migration setup
- Database: schema consistency and versioning

## Requirements
- Fix recurring error:
  - `Schema-validation: missing column [elapsed_seconds] in table [pomodoros]`
- Ensure:
  - Entity model and database schema are always synchronized
- Identify root causes:
  - Entity changed but migration not created
  - Migration exists but not applied
  - Incorrect `ddl-auto` configuration
- Standardize:
  - All schema changes MUST go through migrations
- Handle:
  - Existing DB without proper migration history
  - Dev vs prod inconsistencies
  - Repeated startup failures after code changes

## Constraints
- Do NOT break existing behavior
- Do NOT lose existing data
- Do NOT rely on manual DB fixes
- Keep changes incremental and controlled
- Follow a single migration strategy

## Implementation Notes
- Step 1: Fix immediate issue:
  - Add missing column:
    ```sql
    ALTER TABLE pomodoros ADD COLUMN elapsed_seconds BIGINT;
    ```

- Step 2: Prevent recurrence:
  - Introduce or enforce Flyway (recommended)
  - Create versioned migration:
    - `V2__add_elapsed_seconds.sql`

- Step 3: Align config:
  - Dev:
    - `ddl-auto=update` (optional)
  - Prod:
    - `ddl-auto=validate`

- Step 4: Validate entity:
  ```java
  @Column(name = "elapsed_seconds")
  private Long elapsedSeconds;