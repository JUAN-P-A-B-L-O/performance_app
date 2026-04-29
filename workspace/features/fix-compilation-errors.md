# Feature: fix-missing-objectmapper-bean

## Goal
Resolve application startup failure caused by missing `ObjectMapper` bean in the Spring context, ensuring proper bean configuration and dependency injection across the application.

## Scope
- Affected areas:
  - backend (Spring Boot configuration)
  - security module (SecurityConfig)
  - application context / bean configuration
- Includes:
  - Fixing missing bean definition for `ObjectMapper`
  - Ensuring proper injection in dependent classes (e.g., SecurityConfig)
  - Aligning with Spring Boot auto-configuration when possible
- Does NOT include:
  - Refactoring unrelated beans
  - Changing business logic

## Requirements
- The system must:
  - Start successfully without bean-related errors
  - Provide a valid `ObjectMapper` instance in the application context
- Ensure:
  - `ObjectMapper` is available for injection where required
  - No conflicting or duplicate bean definitions exist
- Prefer:
  - Using Spring Boot auto-configured `ObjectMapper` when available
- Edge cases:
  - Custom configuration overriding default auto-config
  - Multiple `ObjectMapper` beans causing ambiguity
  - Missing dependencies (e.g., Jackson not on classpath)

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Where:
  - `SecurityConfig` (constructor injection)
  - Configuration classes (e.g., @Configuration)
- How:
  - Step 1: Verify if `spring-boot-starter-web` or Jackson dependency is present
  - Step 2:
    - If auto-config is available → remove unnecessary manual injection OR rely on existing bean
    - If not → define a bean:
      - `@Bean public ObjectMapper objectMapper()`
  - Step 3: Ensure no conflicting beans exist (`@Primary` if needed)
  - Step 4: Validate constructor injection matches available beans
- Reuse:
  - Reuse global `ObjectMapper` instead of creating multiple instances
- Important:
  - Avoid creating isolated ObjectMapper instances per class
  - Keep serialization config centralized

## Validation
- How to test:
  - Start application → no startup errors
  - Validate endpoints using JSON serialization/deserialization
- Expected behavior:
  - Application boots successfully
  - JSON handling works as expected across modules
- Regression:
  - Existing serialization behavior must remain consistent

## Done Criteria
- Application starts without bean errors
- `ObjectMapper` is correctly available in the context
- No duplicate or conflicting bean definitions
- All dependent components function correctly