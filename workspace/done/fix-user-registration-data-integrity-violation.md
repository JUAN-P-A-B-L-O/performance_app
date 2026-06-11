# Feature: fix-user-registration-data-integrity-violation

## Goal
Resolve the issue where user registration fails with `DATA_INTEGRITY_VIOLATION`, ensuring new users can register with unique emails while maintaining proper data integrity constraints.

## Scope
- Backend: user module, database constraints, validation logic
- Frontend: signup request handling (optional validation feedback)
- Includes:
  - Fixing duplicate constraint handling
  - Ensuring correct uniqueness validation for email
- Does NOT include:
  - New auth features
  - Changes to login flow

## Requirements
- Fix error:
  - `DATA_INTEGRITY_VIOLATION` on user registration
- Ensure:
  - Email uniqueness is enforced correctly
  - New unique emails can be registered successfully
- Backend must:
  - Check if email already exists before insert
  - Return proper error when duplicate occurs
- Database must:
  - Have unique constraint only on intended fields (e.g., email)
- Validate:
  - Email normalization (case-insensitive)
  - No accidental duplication due to casing (e.g., Test@email vs test@email)
- Edge cases:
  - Duplicate email (same or different casing)
  - Hidden constraints (e.g., username, other fields)
  - Stale DB state with test data

## Constraints
- Do NOT break existing behavior
- Do NOT remove necessary constraints
- Do NOT change API contracts unnecessarily
- Keep changes incremental and localized

## Implementation Notes
- Step 1: Identify constraint source
  - Check DB:
    ```sql
    SELECT * FROM users WHERE email = '<test_email>';
    ```
  - Verify unique indexes:
    ```sql
    \d users;
    ```

- Step 2: Validate backend logic
  - Before saving:
    ```java
    if (userRepository.existsByEmailIgnoreCase(email)) {
        throw new BusinessException("Email already in use");
    }
    ```

- Step 3: Normalize email
  - Convert to lowercase before saving:
    ```java
    email = email.toLowerCase().trim();
    ```

- Step 4: Inspect entity
  - Ensure:
    ```java
    @Column(unique = true)
    private String email;
    ```

- Step 5: Clean test data (if needed)
  - Remove conflicting records:
    ```sql
    DELETE FROM users WHERE email = '<conflicting_email>';
    ```

- Important:
  - Do NOT rely only on DB exception → validate at service level
  - Keep DB constraint as safety net
  - Ensure consistent behavior between environments

## Validation
- Register with new email → success
- Register with duplicate email → controlled error (not generic DB error)
- Test different casing → treated as same email
- No unexpected integrity violations

## Done Criteria
- Registration works for unique emails
- Duplicate emails are properly handled
- No generic `DATA_INTEGRITY_VIOLATION` leaks to frontend
- System maintains data integrity correctly