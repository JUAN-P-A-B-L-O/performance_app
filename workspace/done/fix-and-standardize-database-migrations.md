# Feature: fix-and-standardize-database-migrations

## Goal
Identify and resolve all migration-related issues in the project, ensuring the database schema is always consistent with JPA entities and preventing runtime failures like missing columns (e.g., `elapsed_seconds`). :contentReference[oaicite:0]{index=0}

## Scope
- Backend: JPA entities, migration system (Flyway/Liquibase/manual)
- Database: schema structure, versioning, consistency
- Config: Hibernate ddl-auto and migration setup

## Requirements
- Fix all schema inconsistencies:
  - Missing columns
  - Wrong column names or types
  - Outdated schema vs code
- Ensure:
  - Every entity field is reflected in database
  - Naming strategy is consistent (camelCase ↔ snake_case)
- Migration system must:
  - Be deterministic and versioned
  - Run automatically on application startup
- Standardize:
  - Use migrations for ALL schema changes
  - Avoid relying on `ddl-auto=update` outside dev
- Handle cases:
  - Existing DB without migrations
  - Partial migrations applied
  - Conflicting schema states across environments

## Constraints
- Do NOT break existing behavior
- Do NOT lose existing data
- Do NOT change API contracts
- Keep changes incremental and localized
- Follow a single migration strategy (no mixing approaches)

## Implementation Notes
- Step 1: Diagnose current state
  - Compare entities vs DB schema
  - Identify all mismatches (e.g., missing `elapsed_seconds`)
- Step 2: Define migration strategy:
  
  If NONE exists:
  - Introduce Flyway (recommended)

  If exists:
  - Fix broken or missing migrations

- Step 3: Create migrations for all inconsistencies:
  - Example:
    ```sql
    ALTER TABLE pomodoros ADD COLUMN elapsed_seconds BIGINT;
    ```

- Step 4: Configure Hibernate:
  - Dev:
    - `ddl-auto=update` (optional)
  - Prod:
    - `ddl-auto=validate`

- Step 5: Ensure:
  - Migrations are idempotent (safe to run once)
  - Proper versioning (V1__, V2__, etc.)

- Step 6: Clean up:
  - Remove manual DB changes
  - Remove duplicated schema logic

- Important:
  - Never let entity evolve without migration
  - DB = source of truth for persistence
  - Avoid silent schema drift

## Validation
- Start application → no schema validation errors
- All migrations run successfully on startup
- Create/read/update entities → works correctly
- Test in:
  - Clean DB (fresh start)
  - Existing DB (upgrade scenario)

## Done Criteria
- All migration issues resolved
- Schema fully aligned with entities
- Application starts without errors
- Migration process is consistent and reliable
- No more runtime schema mismatches