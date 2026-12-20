# Attendance Management System — Project & AI Coding Rules

These rules are **mandatory** for all developers and AI coding assistants working in this repository.

## 1. Fixed Workspace Locations

- **Root:** `D:\Asp.net core_Project\Attendance-Management-System`
- **Backend:** `D:\Asp.net core_Project\Attendance-Management-System\Backend`
- **Frontend:** `D:\Asp.net core_Project\Attendance-Management-System\Frontend\attendance-management`
- **Docs:** `D:\Asp.net core_Project\Attendance-Management-System\docs`

Never create duplicate project roots, nested `.git` repositories, or stray projects outside these locations.

## 2. Backend Architecture Rules (.NET 10 Modular Monolith + Clean Architecture)

- Keep **one deployable host** (`AttendanceManagement.API`) and **one Class Library per business module** under `Backend/src/Modules/`.
- Target **`net10.0`** (pinned by `Backend/global.json` SDK `10.0.202`).
- Maintain strict 4-folder separation inside every business module:
  - `Contracts/` — public interfaces and DTOs for cross-module calls
  - `Domain/` — entities, enums, and pure domain logic (no EF Core/API dependency)
  - `Application/` — MediatR commands/queries, FluentValidation validators, handlers
  - `Infrastructure/` — EF Core `DbContext`, `IEntityTypeConfiguration<T>`, migrations, contract services
- **Strict isolation:** Never query or inject another module's `DbContext` or internal entities directly.
- **No circular references:** Respect the acyclic DAG (`Employees → Auth, Shifts`; `Attendance → Employees, Shifts, Holidays`; `Leaves → Employees, Attendance`; `Dashboard/Reports → Contracts only`).
- Keep `SharedKernel` minimal — only genuinely cross-cutting abstractions (`BaseEntity`, `Result`, `PagedResult`, `Exceptions`, `IDateTimeProvider`, `ValidationBehavior`).
- Use `MediatR` `12.5.0` (Apache 2.0) — do not upgrade blindly to license-gated major versions.

## 3. Frontend Architecture Rules (Angular 20 Standalone)

- Use **Standalone Components** only — never introduce `NgModule`.
- Organize code strictly into `core/`, `shared/`, `layout/`, and lazy-loaded `features/`.
- Use **Angular Signals** for reactive UI state, **Reactive Forms** for user inputs, and functional guards/interceptors (`CanActivateFn`, `HttpInterceptorFn`).
- Always keep API base URLs in `src/environments/` (`environment.development.ts` for local dev, `environment.ts` for production — never hardcode `localhost` in production).
- Reuse `ToastService` for user feedback and handle loading, empty, and error states cleanly.

## 4. Security & Configuration Rules

- **Never** hardcode passwords, JWT secret keys, connection strings, or API keys in source code or committed JSON files.
- Use `dotnet user-secrets` for local development and environment variables / secret vaults in production.
- **Never** use `AllowAnyOrigin()` in CORS policies — always read explicit origins from `Cors:AllowedOrigins`.
- **Never** expose database entities directly from API endpoints — always return DTOs.
- Use `PasswordHasher<User>` (PBKDF2 with random salt); never store plaintext passwords.
- Enforce role-based authorization policies (`AdminOnly`, `AdminOrHR`, `AuthenticatedUser`) and object-level ownership checks on employee-scoped endpoints.
- Keep `Swagger UI` and `DevAdminSeeder` strictly limited to `Development`.
- Use `GlobalExceptionHandler` (`ProblemDetails`) for centralized, consistent error responses without leaking stack traces.

## 5. Quality, Verification & Git Rules

- Inspect existing files before modifying; **never** overwrite or delete existing code without explicit approval.
- Verify every change before marking it complete:
  - Backend: `dotnet build AttendanceManagement.sln` (**0 Warnings, 0 Errors**) + `dotnet test AttendanceManagement.sln`
  - Frontend: `npm run build` + `npx ng test --watch=false --browsers=ChromeHeadless`
  - Database: verify tables/indexes directly when schema changes
- Use **one Git branch per phase/feature** (e.g., `feature/project-setup`, `feature/database-setup`, etc.). Never push directly to `main` without explicit approval.
- Never commit build/cache artifacts (`bin/`, `obj/`, `node_modules/`, `dist/`, `.angular/`, `*.user`, `logs/`).
