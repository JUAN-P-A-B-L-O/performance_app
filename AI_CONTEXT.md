# AI Context

## 1. System
- Repo: `performance_app`
- Backend source of truth: `backend/performanceApp`
- Frontend source of truth: `frontend/pomodoro-web`
- Product shape: mixed workspace, not a farm system
- Main parts:
  - Spring Boot backend for auth/users/pomodoro
  - React pomodoro UI
  - larger gym/workout frontend module using mock/localStorage data

## 2. Stack
- Backend: Java 17, Spring Boot `4.0.0`, Web, JPA, Validation, Security, Flyway, PostgreSQL
- Backend DB config: `jdbc:postgresql://localhost:5432/performance_app_db`, `ddl-auto=validate`
- Flyway path: `src/main/resources/db/migration`
- H2 config exists only as commented-out properties
- Frontend: React `19`, TypeScript, Vite, React Router `7`, Axios
- `@tanstack/react-query` is installed but not central in current flows
- Styling: CSS modules + global/theme SCSS

## 3. Backend Architecture
- Base package: `com.juan.performanceApp`
- Style: feature modules with partial layered/hexagonal naming
  - `adapter/web`
  - `application/service`
  - `domain/model|repository|service|exception`
  - `infrastructure/persistence|token|config`
- Controllers are thin
- Application services are mostly pass-through orchestration
- Domain interfaces are adapted to Spring Data JPA wrappers
- DTO/domain/entity conversion is mapper-driven

## 4. Backend Modules

### Auth
- Files under `auth/adapter`, `auth/application`, `auth/infrastructure`
- Endpoint: `POST /auth`
- Request DTO: `UserLoginDto(email,password)` with `@NotNull`
- Response DTO: `LoginResponseDto(accessToken, accessTokenExpiresInSeconds, refreshToken, refreshTokenExpiresInSeconds)`
- Real behavior today:
  - `JwtAuthService.login()` ignores credentials
  - generates tokens for random UUID user with role list `["teste"]`
  - `JwtTokenService.generateAccessToken()` and `generateRefreshToken()` return `"teste"`
  - `JwtTokenService.valitadeToken()` and `parse()` return `null`
- Consequence: requests with `Authorization: Bearer ...` can fail inside `JwtAuthenticationFilter` because `!tokenService.valitadeToken(token)` dereferences a `null` `Boolean`

### Users
- Endpoint: `POST /users`
- Controller only exposes create
- Request DTO: `UserDto(name,email,age,password)`
- Response DTO: `UserDtoResponse(id,name,email)`
- `UserDto` has no bean-validation annotations; controller uses `@Valid` but there is little to validate
- Domain `User`:
  - immutable
  - lowercases and trims email
  - requires nonblank `name`, `email`, `passwordHash`
  - rejects email without `@`
- `age` is accepted by DTO but ignored by mapper/domain/persistence
- `findByEmail` exists in service/repository contracts but is unimplemented
- `UserJpaRepository` declares no query helpers beyond base `JpaRepository`
- DB unique email exists; duplicate-email failures likely surface as raw persistence errors because there is no handler for them

### Pomodoro Groups
- Endpoints:
  - `GET /pomodoro-groups`
  - `GET /pomodoro-groups/{id}`
  - `POST /pomodoro-groups`
- Request DTO: `CreatePomodoroGroupDto(name,description)`
- Response DTO: `PomodoGroupResponseDto(id,name,description)`
- No update/delete endpoints
- Controller uses `@Valid`, but DTO has no validation annotations
- DB/entity require non-null `name` and `description`; DTO still allows `null`
- Missing group id throws `ResourceNotFoundException`

### Pomodoros
- Endpoints:
  - `GET /pomodoros`
  - `GET /pomodoros/{id}`
  - `POST /pomodoros/start`
- Start DTO: `CreatePomodoroDto(minutes,type,pomodoroGroupId)`
  - `minutes`: `@NotNull`, min `1`, max `240`
  - `type`: `@NotNull`, enum `PomodoroType`
  - `pomodoroGroupId`: nullable in DTO type
- Important boundary detail: controller does **not** use `@Valid` on `POST /pomodoros/start`, so bean validation on `CreatePomodoroDto` does not execute
- Domain `Pomodoro`:
  - created by `Pomodoro.start(groupId,type,minutes)`
  - owns `finish()` and `isFinished()`
  - fields: `id`, `minutes`, `type`, `pomodoroGroupId`, `_createdAt`, `_finishedAt`
- `PomodoroGroupId` rejects `null`, so missing `pomodoroGroupId` fails before persistence
- Enum values: `POMODORO`, `BREAK`
- Repository rules:
  - save checks referenced group exists before insert
  - missing group/id throws `ResourceNotFoundException`
- No finish endpoint exists in backend
- Mapping hazard: `PomodoroEntityMapper.toDomain()` uses `entity.getGroup().getId()` as the pomodoro id, so returned domain/DTO ids can be the group id instead of the session id

## 5. Persistence / Schema
- Main tables:
  - `pomodoros(id, minutes, type, group_id, _created_at, finished_at)`
  - `pomodoro_groups(id, name, description)`
  - `users(id, name, email unique, password_hash, created_at, updated_at)`
- Key migrations:
  - `V3` creates `pomodoros`
  - `V4` renames `_createdAt` -> `_created_at`
  - `V5` creates `pomodoro_groups`
  - `V6` adds FK `pomodoros.group_id -> pomodoro_groups.id`
  - `V7` adds `finished_at`
  - `V8` creates `users`
- JPA model is relation-based, not scalar-id only
  - `PomodoroEntity` has `@ManyToOne` to `PomodoroGroupEntity`
- `UserEntity` does not map `created_at` / `updated_at`

## 6. Errors / Security
- `GlobalExceptionHandler` only handles `ResourceNotFoundException`
- 404 payload shape:
  - `timestamp`
  - `errorCode`
  - `message`
  - `resource`
  - `id`
- No custom centralized handling for validation, auth, or DB integrity failures
- Security is effectively open:
  - `requestMatchers("/**").permitAll()`
  - `anyRequest().authenticated()` is unreachable
- JWT filter is still registered before `UsernamePasswordAuthenticationFilter`
- Intended filter behavior: read `Authorization: Bearer <token>` and set principal to user id with empty authorities
- Actual behavior today is blocked by placeholder token service returning `null`

## 7. Frontend Architecture
- Main folders:
  - `src/pages`: landing, login, pomodoro home, gym shell
  - `src/features`: timer card, create-group modal
  - `src/modules/gym`: domain, mocks, pages, components, routes, services
  - `src/api`: axios client + pomodoro/group API wrappers
  - `src/services`: auth localStorage + mock auth service
  - `src/domain`: pomodoro UI/domain helpers
- Alias: `@ -> src`

## 8. Frontend Routes / Flows

### Routes
- `/` -> landing
- `/login` -> login
- `/pomodoro` -> pomodoro home
- `/gym` and `/gym/*` -> protected gym routes
- unknown path -> landing

### Auth
- `authStorage.ts` localStorage keys:
  - `auth.token`
  - `auth.user`
- `ProtectedRoute` only checks token presence in localStorage
- `authService.login()` is mock-only:
  - waits ~500-900ms
  - 10% chance of `"NETWORK_ERROR"`
  - accepts only password `"123456"`
  - returns token `"mock-jwt-token"`
- Login page does not call backend `/auth`
- Successful login navigates to `/`, not `/gym`

### Pomodoro UI
- `HomePage` stores groups in localStorage key `pomodoro_groups_v1`
- Group creation is local-only; modal only collects `name`
- `TimerCard`:
  - requires selected group id before start
  - calls `startPomodoro()` on start
  - calls `finishPomodoro()` when countdown reaches zero
  - updates `document.title`
  - sets `data-theme` on `document.documentElement`
- UI timer modes:
  - `pomodoro` -> 25 min
  - `short` -> 5 min
  - `long` -> 15 min

### Gym Module
- Frontend-only module today
- `gymRepository` points to `GymRepositoryMock`
- `GymRepositoryApi` exists but every method throws `"API repository not implemented"`
- Mock repo seeds localStorage once, then persists:
  - user profile
  - exercises
  - programs
  - workouts
  - body weight
  - nutrition
  - meal templates
  - recovery
  - goals
- Domain helpers include:
  - workout volume
  - Epley 1RM
  - 7-day moving average
  - simple load progression suggestion
  - validators for weight, reps, RPE, sleep quality

## 9. Frontend/Backend Contract Gaps
- Frontend expects `POST /pomodoros/{id}/finish`; backend has no such endpoint
- Frontend pomodoro types: `POMODORO | SHORT_BREAK | LONG_BREAK`; backend enum: `POMODORO | BREAK`
- Frontend `PomodoroSession` shape expects `groupId`, `startedAt`, `finishedAt`; backend response DTO is `id, minutes, type, date, pomodoroGroupId`
- Backend pomodoro mapper currently returns wrong `id`, which makes the mismatch worse
- Frontend group API assumes:
  - update/delete endpoints
  - optional `createdAt`
  - create payload with only `name`
- Backend group API actually supports list/get/create only, and create expects `name` + `description`
- `HomePage` bypasses group API entirely and uses localStorage

## 10. Tests / Change Guardrails
- Backend tests are minimal:
  - `PerformanceAppApplicationTests.contextLoads()`
  - `PomodoroTest` only checks `finish()` state change
- No frontend tests found
- For future work:
  - treat backend controllers/contracts as source of truth before changing frontend APIs
  - keep controllers thin and move behavior into services/domain
  - reuse existing mapper/repository pattern
  - be explicit when fixing placeholder/mock behavior vs adding features
  - auth/security are still placeholder implementations

## 11. Frontend Visual System
- Product direction: light, energetic, high-contrast, and progression-oriented
- Global design tokens live in `frontend/pomodoro-web/src/styles/theme.scss`
- Typography:
  - `Manrope Variable` for body and controls
  - `Space Grotesk Variable` for headings, metrics, and timer values
- Module accents:
  - Pomodoro/focus: coral and orange
  - Gym/progress: green and teal
  - Analytics/data: blue
- Shared UI rules:
  - use semantic tokens instead of hardcoded colors
  - use white surfaces over the off-white app background
  - keep secondary text at `--muted` contrast or stronger
  - use `--radius-sm|md|lg|xl|pill` instead of new radius values
  - reserve gradients for primary actions, progress, achievements, and hero emphasis
- Gym gamification:
  - dashboard level and XP are derived from completed workouts
  - goals and progress bars are the primary progression feedback
- Preserve the light visual system across both modules; mode changes should update accents, not replace the full UI theme
