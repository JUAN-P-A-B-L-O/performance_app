# Feature: create-default-admin-user

## Goal
Ensure a default admin user is automatically created in the system when no admin exists, enabling initial access to the application.

## Scope
- Backend: user module, application startup logic
- Database: users table
- Includes:
  - Auto-creation of admin user
  - Secure password handling
- Does NOT include:
  - UI for admin creation
  - Role management beyond basic admin flag/role

## Requirements
- On application startup:
  - Check if an admin user already exists
  - If NOT:
    - Create user with:
      - Email: `adm@gmail.com`
      - Password: `admin123` (must be hashed)
      - Role: ADMIN (or equivalent)
- Ensure:
  - Password is securely hashed (e.g., BCrypt)
  - Admin is not duplicated on restart
- Must support:
  - Idempotent behavior (safe to run multiple times)
- Edge cases:
  - Admin already exists → do nothing
  - Email conflict → skip creation safely

## Constraints
- Do NOT store raw passwords
- Do NOT create duplicate admin users
- Keep logic isolated (startup/init only)
- Follow existing auth/user architecture

## Implementation Notes
- Where:
  - Application startup (e.g., CommandLineRunner or ApplicationRunner)
- How:
  - Check:
    ```java
    if (!userRepository.existsByEmail("adm@gmail.com")) {
        // create admin
    }
    ```
  - Create user:
    ```java
    User admin = new User();
    admin.setEmail("adm@gmail.com");
    admin.setPasswordHash(passwordEncoder.encode("admin123"));
    admin.setRole(Role.ADMIN);
    ```
- Reuse:
  - Existing UserService and PasswordEncoder
- Important:
  - Normalize email (lowercase)
  - Avoid hardcoding in multiple places
  - Optionally move credentials to environment variables (recommended for prod)

## Validation
- Start application with empty DB → admin is created
- Restart application → no duplicate admin
- Login with admin credentials → success
- Password is stored hashed

## Done Criteria
- Admin user is created automatically when missing
- No duplication occurs
- Credentials work correctly
- Security best practices are respected