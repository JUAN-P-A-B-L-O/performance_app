# Feature: fix-user-created-at-not-null-constraint

## Goal
Resolve user registration failure caused by database NOT NULL constraint on `created_at`, ensuring all required fields are properly populated during user creation.

## Scope
- Backend: user entity, service layer, persistence
- Database: users table constraints
- Includes:
  - Fixing missing `created_at` value on insert
- Does NOT include:
  - Changes to authentication logic
  - Changes to API contracts

## Requirements
- Fix error:
  - `null value in column "created_at" violates not-null constraint`
- Ensure:
  - `created_at` is always populated when creating a user
- Must support:
  - Automatic timestamp generation
- Validate:
  - No insert happens with null `created_at`
- Edge cases:
  - Manual user creation
  - Missing field in DTO
  - Legacy records

## Constraints
- Do NOT break existing behavior
- Do NOT remove NOT NULL constraint
- Keep changes minimal and localized
- Follow existing entity patterns

## Implementation Notes
- Root cause:
  - Entity does not populate `createdAt`
  - DB requires it (NOT NULL)

- Fix using ONE approach:

  Option A (recommended - entity level):
  ```java
  @Column(name = "created_at", nullable = false)
  private LocalDateTime createdAt;

  @PrePersist
  public void prePersist() {
      this.createdAt = LocalDateTime.now();
  }