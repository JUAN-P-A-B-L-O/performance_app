# AI Context

## System
- Repo: `performance_app`
- Actual backend: `backend/performanceApp`
- Actual frontend: `frontend/pomodoro-web`
- Current product is not a farm system. It is a mixed workspace with:
  - a Spring Boot pomodoro/user/auth backend
  - a React pomodoro UI
  - a larger gym/workout frontend module backed by mock/local storage data

## Backend Stack
- Java 17
- Spring Boot `4.0.0`
- Dependencies: Web, Data JPA, Validation, Security, Flyway
- DB runtime: PostgreSQL at `jdbc:postgresql://localhost:5432/performance_app_db`
- ORM mode: `spring.jpa.hibernate.ddl-auto=validate`
- Flyway migrations live in `src/main/resources/db/migration`
- No active H2/local profile in code; H2 config is commented out

## Backend Structure
- Base package: `com.juan.performanceApp`
- Style is feature-modular with partial layered/hexagonal naming:
  - `adapter/web`
  - `application/service`
  - `domain/model|repository|service|exception`
  - `infrastructure/persistence|token|config`
- Controllers are thin
- Services are mostly pass-through orchestration
- Repository adapters bridge domain interfaces to Spring Data JPA
- Mappers convert DTO <-> domain and domain <-> entity

## Backend Modules

### Auth
- Files under `auth/adapter`, `auth/application`, `auth/infrastructure`
- Endpoint: `POST /auth`
- Request DTO: `UserLoginDto(email, password)` with `@NotNull`
- Response DTO: `LoginResponseDto(accessToken, accessTokenExpiresInSeconds, refreshToken, refreshTokenExpiresInSeconds)`
- Current auth implementation is placeholder:
  - `JwtAuthService.login()` ignores credentials and returns generated tokens for a random UUID user
  - `JwtTokenService.generateAccessToken()` and `generateRefreshToken()` return `"teste"`
  - `JwtTokenService.valitadeToken()` and `parse()` are not implemented

### Users
- Endpoint: `POST /users`
- Controller only exposes create
- Request DTO: `UserDto(name, email, age, password)`
- Response DTO: `UserDtoResponse(id, name, email)`
- Domain `User`:
  - immutable
  - normalizes email to lowercase
  - validates nonblank `name`, `email`, `passwordHash`
  - rejects emails without `@`
- `age` exists in request DTO but is ignored by mapper/domain/persistence
- Repository support:
  - `create(User)` implemented
  - `findByEmail(String)` declared but unimplemented in service and repository
- Persistence table: `users`

### Pomodoro Groups
- Endpoints:
  - `GET /pomodoro-groups`
  - `GET /pomodoro-groups/{id}`
  - `POST /pomodoro-groups`
- Request DTO: `CreatePomodoroGroupDto(name, description)`
- Response DTO: `PomodoGroupResponseDto(id, name, description)`
- No update/delete endpoints in backend
- No bean-validation annotations on group DTO fields
- Missing group id returns `ResourceNotFoundException`

### Pomodoros
- Endpoints:
  - `GET /pomodoros`
  - `GET /pomodoros/{id}`
  - `POST /pomodoros/start`
- Create DTO: `CreatePomodoroDto(minutes, type, pomodoroGroupId)`
  - `minutes`: `@NotNull`, min `1`, max `240`
  - `type`: `@NotNull`, enum `PomodoroType`
  - `pomodoroGroupId`: optional in DTO, but persistence expects a real group id
- Domain `Pomodoro`:
  - created via `Pomodoro.start(groupId, type, minutes)`
  - owns `finish()` and `isFinished()`
  - tracks `id`, `minutes`, `type`, `pomodoroGroupId`, `_createdAt`, `_finishedAt`
- Enum `PomodoroType` only has:
  - `POMODORO`
  - `BREAK`
- Repository rules:
  - save checks `pomodoroGroupId` exists before persisting
  - missing group/id throws `ResourceNotFoundException`
- No backend endpoint to finish a pomodoro session

## Backend Persistence
- Migrations:
  - `V3` creates `pomodoros(id, minutes, type, group_id, _createdAt)`
  - `V4` renames `_createdAt` to `_created_at`
  - `V5` creates `pomodoro_groups(id, name, description)`
  - `V6` adds FK `pomodoros.group_id -> pomodoro_groups.id`
  - `V7` adds `pomodoros.finished_at`
  - `V8` creates `users(id, name, email unique, password_hash, created_at, updated_at)`
- JPA model is not scalar-id only:
  - `PomodoroEntity` uses `@ManyToOne` to `PomodoroGroupEntity`
- Persistence classes are thin wrappers over `JpaRepository`

## Backend Error/Security Behavior
- `GlobalExceptionHandler` only handles `ResourceNotFoundException`
- 404 payload shape:
  - `timestamp`
  - `errorCode`
  - `message`
  - `resource`
  - `id`
- No centralized custom handling for validation/auth failures
- Security is currently effectively open:
  - `SecurityConfig` uses `requestMatchers("/**").permitAll()`
  - `anyRequest().authenticated()` is unreachable because of the blanket permit rule
- JWT filter is still registered before `UsernamePasswordAuthenticationFilter`
- Filter reads `Authorization: Bearer <token>` and would set authentication to user id only, with empty authorities

## Frontend Stack
- React `19`
- TypeScript
- Vite with alias `@ -> src`
- React Router `7`
- Axios
- TanStack React Query is installed but not central to current flow
- Styling uses CSS modules plus global/theme SCSS

## Frontend Structure
- `src/pages`: landing, login, home, gym shell page
- `src/features`: pomodoro timer and group modal
- `src/modules/gym`: domain, pages, components, mocks, services, routes
- `src/api`: axios client and pomodoro HTTP calls
- `src/services`: auth local storage + mock auth service
- `src/domain`: pomodoro UI/domain helpers

## Frontend Routes
- `/` -> landing
- `/login` -> login
- `/pomodoro` -> pomodoro home
- `/gym` and `/gym/*` -> protected gym routes
- unknown paths -> landing

## Frontend Auth
- `authStorage.ts` uses localStorage keys:
  - `auth.token`
  - `auth.user`
- `ProtectedRoute` only checks localStorage token presence
- `authService.login()` is mock-only:
  - waits 500-900ms
  - fails with 10% random `"NETWORK_ERROR"`
  - accepts only password `"123456"`
  - returns `mock-jwt-token`
- Frontend login does not call backend `/auth`

## Frontend Pomodoro Flow
- `HomePage` currently stores group list in localStorage key `pomodoro_groups_v1`
- Group creation in UI is local-only, not API-backed
- `TimerCard`:
  - requires selected group id
  - calls `startPomodoro()` on start
  - calls `finishPomodoro()` when countdown reaches zero
  - updates `document.title`
  - sets `data-theme` on `document.documentElement`
- UI timer modes:
  - `pomodoro` -> 25 min
  - `short` -> 5 min
  - `long` -> 15 min

## Frontend Gym Module
- Gym is a standalone frontend-only module today
- `gymRepository` points to `GymRepositoryMock`
- `GymRepositoryApi` exists but every method throws `"API repository not implemented"`
- Mock repository:
  - seeds localStorage once
  - persists user, exercises, programs, workouts, body weight, nutrition, meal templates, recovery, goals
- Gym domain includes:
  - user profile
  - exercises/programs/workouts
  - body weight
  - nutrition
  - recovery
  - goals
- Utility/domain rules present for:
  - volume and 1RM calculations
  - moving average
  - simple progression suggestion
  - weight/reps/RPE/sleep validation

## Current Frontend/Backend Mismatches
- Frontend expects `finishPomodoro(sessionId)` -> `POST /pomodoros/{id}/finish`; backend has no such endpoint
- Frontend pomodoro types are `POMODORO | SHORT_BREAK | LONG_BREAK`; backend enum is only `POMODORO | BREAK`
- Frontend `PomodoroSession` expects fields like `groupId`, `startedAt`, `finishedAt`; backend response DTO is `id, minutes, type, date, pomodoroGroupId`
- Frontend group API file assumes:
  - update/delete endpoints
  - optional `createdAt`
  - create with only `name`
  - backend only supports list/get/create and create DTO includes `description`
- Frontend home page bypasses existing group API and uses localStorage directly

## Tests
- Backend tests are minimal:
  - `PerformanceAppApplicationTests.contextLoads()`
  - `PomodoroTest` for `finish()` state change
- No frontend tests found

## Change Guardrails
- Treat `backend/performanceApp` as backend source of truth
- Verify real controller endpoints before changing frontend API calls
- Keep controllers thin and business logic in services/domain methods
- Reuse existing mapper/repository pattern instead of introducing new architecture
- Be explicit when fixing current mock/stub behavior vs adding new features
- For auth/security work, note that both backend JWT and frontend login are still placeholder implementations
