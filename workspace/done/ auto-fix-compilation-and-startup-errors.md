# Feature: auto-fix-compilation-and-startup-errors

## Goal
Continuously execute the project, detect compilation or runtime startup errors, and iteratively fix them until the application runs successfully without failures.

## Scope
- Backend: full Spring Boot application
- Build system: Maven
- Database: schema/migrations
- Includes:
  - Compilation errors
  - Bean creation errors
  - Hibernate/schema errors
  - Runtime startup failures

## Requirements
- The system must:
  - Attempt to run the project (`mvn clean install` + startup)
  - Capture ALL errors from:
    - Compilation
    - Application startup
- For each error:
  - Identify root cause (not just symptom)
  - Apply minimal fix
  - Re-run the project
- Repeat until:
  - Application starts successfully (no exceptions)
- Must handle:
  - Missing classes/packages
  - Bean injection errors
  - Schema validation errors (e.g., missing columns)
  - Misconfigurations (security, ObjectMapper, etc.)
- Edge cases:
  - Multiple cascading errors
  - Fix introduces new error → continue loop

## Constraints
- Do NOT break existing behavior
- Do NOT introduce unnecessary refactors
- Keep fixes minimal and localized
- Follow existing architecture and patterns
- Do NOT silence errors (must fix root cause)

## Implementation Notes
- Execution loop:
  1. Run:
     - `mvn clean install`
     - Start application
  2. Capture error
  3. Classify error type:
     - Compilation → missing symbol/package
     - Bean → missing dependency/config
     - Hibernate → schema mismatch
     - Runtime → logic/config issue
  4. Apply fix
  5. Repeat

- Common fixes:
  - Compilation:
    - Fix imports / create missing classes
  - Bean errors:
    - Define missing beans (e.g., ObjectMapper)
  - Hibernate errors:
    - Create migration:
      ```sql
      ALTER TABLE <table> ADD COLUMN <column>;
      ```
  - Config:
    - Fix properties (application.yml)

- For schema errors (CRITICAL):
  - NEVER ignore
  - ALWAYS align DB with entity
  - Prefer migration over ddl-auto

- Important:
  - Fix root cause, not workaround
  - Do NOT disable validation to hide errors
  - Maintain deterministic behavior

## Validation
- Application builds successfully
- Application starts without exceptions
- No Hibernate validation errors
- No missing beans or runtime failures

## Done Criteria
- `mvn clean install` passes
- Application starts successfully
- No errors in logs
- All detected issues resolved
- System is stable and runnable