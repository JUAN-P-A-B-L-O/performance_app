# Feature: fix-missing-packages-and-symbols

## Goal
Resolve compilation errors related to missing packages and unresolved symbols (e.g., `package ... does not exist`, `cannot find symbol`) by restoring consistency between project structure, imports, and class definitions.

## Scope
- Affected areas:
  - backend (Java / Spring Boot)
  - build system (Maven/Gradle)
- Includes:
  - Fixing broken imports
  - Restoring/moving missing classes (e.g., ResourceNotFoundException)
  - Aligning package structure with code references
- Does NOT include:
  - Refactoring unrelated modules
  - Changing business logic

## Requirements
- The system must:
  - Compile successfully without errors
  - Resolve all missing package and symbol issues
- For errors like:
  - `package X does not exist`
  - `cannot find symbol`
- Ensure:
  - All referenced classes actually exist
  - Imports match real package paths
  - Class names are correct and consistent
- Specific cases:
  - Exception classes (e.g., ResourceNotFoundException) must exist and be accessible
  - GlobalExceptionHandler must import valid exception classes
- Edge cases:
  - Classes moved but imports not updated
  - Incorrect package declarations inside files
  - Build cache inconsistencies

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Where:
  - Check:
    - `domain.exception` package
    - `adapter.web.exception` (GlobalExceptionHandler)
    - Any shared/exception modules
- How:
  - Step 1: Locate missing classes
    - If they exist → fix imports
    - If they don’t exist → recreate them following project pattern
  - Step 2: Validate package declarations at top of files
  - Step 3: Ensure folder structure matches package names
  - Step 4: Rebuild project (`mvn clean install` or equivalent)
- Reuse:
  - Reuse existing exception patterns (base exception, handlers)
- Important:
  - Avoid duplicating exception classes in multiple packages
  - Prefer centralizing common exceptions (e.g., shared/exception)
  - Keep exception hierarchy consistent

## Validation
- How to test:
  - Run full project build (compile phase)
  - Run tests (if available)
- Expected behavior:
  - No compilation errors
  - GlobalExceptionHandler correctly handles exceptions
- Regression:
  - Existing exception handling behavior must remain unchanged

## Done Criteria
- All missing package/symbol errors are resolved
- Project compiles successfully
- Exception classes are properly structured and imported
- No duplication or inconsistency in exception handling