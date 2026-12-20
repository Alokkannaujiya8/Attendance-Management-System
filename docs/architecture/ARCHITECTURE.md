# Attendance Management System (AMS) — Architecture Guide

## 1. Architectural Style

AMS uses **Modular Monolith + Clean Architecture**:

- **Single deployable API host:** `Backend/src/API/AttendanceManagement.API` (.NET 10)
- **Single SharedKernel:** `Backend/src/Shared/AttendanceManagement.SharedKernel`
- **8 independent Business Modules** (one Class Library `.csproj` per module under `Backend/src/Modules/`)
- **Single SQL Server database (`AttendanceManagementDB`)** with **per-module SQL schemas** and isolated `__EFMigrationsHistory` tables
- **Angular 20 Standalone SPA:** `Frontend/attendance-management`

## 2. Backend Module Boundaries & Dependency DAG

Each business module separates concerns internally into:

- `Contracts/` — Explicit public interfaces & DTOs (the **only** API other modules may consume)
- `Domain/` — Entities, enums, value logic, and pure business rules
- `Application/` — CQRS Commands/Queries (MediatR 12.5), FluentValidation validators, DTO mapping
- `Infrastructure/` — EF Core `DbContext`, entity configurations, migrations, contract implementations, external exporters

### Acyclic Module Dependency Graph (No Circular References)

```mermaid
flowchart LR
    API["AttendanceManagement.API"] --> AUTH["Auth"]
    API --> EMP["Employees"]
    API --> ATT["Attendance"]
    API --> LVE["Leaves"]
    API --> SHF["Shifts"]
    API --> HOL["Holidays"]
    API --> DSH["Dashboard"]
    API --> RPT["Reports"]

    EMP -.->|"IAuthContract"| AUTH
    EMP -.->|"IShiftContract"| SHF
    ATT -.->|"IEmployeeContract"| EMP
    ATT -.->|"IShiftContract"| SHF
    ATT -.->|"IHolidayContract"| HOL
    LVE -.->|"IEmployeeContract"| EMP
    LVE -.->|"IAttendanceContract"| ATT
    DSH -.->|"IEmployeeContract"| EMP
    DSH -.->|"IAttendanceContract"| ATT
    DSH -.->|"ILeaveContract"| LVE
    DSH -.->|"IHolidayContract"| HOL
    RPT -.->|"IEmployeeContract"| EMP
    RPT -.->|"IAttendanceContract"| ATT
```

### Key Boundary Rules

1. No module may access another module's `DbContext`, entities, or internal repositories directly.
2. Cross-module calls go strictly through `Contracts/` interfaces (`IAuthContract`, `IShiftContract`, `IHolidayContract`, `IEmployeeContract`, `IAttendanceContract`, `ILeaveContract`).
3. Leave approval writes `OnLeave` attendance rows via `IAttendanceContract.MarkApprovedLeaveAsync(...)`, avoiding any circular reference between `Attendance` and `Leaves`.
4. `Dashboard` and `Reports` have **no `DbContext`** of their own — they aggregate read-only data through module contracts.

## 3. Request Processing Pipeline

```text
Angular 20 SPA
  → authInterceptor (attaches Bearer JWT)
  → Serilog Request Logging
  → GlobalExceptionHandler (RFC 7807 ProblemDetails)
  → HTTPS Redirection
  → CORS (AllowAngularClient)
  → JWT Authentication & Role-Based Authorization (AdminOnly / AdminOrHR / AuthenticatedUser)
  → Minimal API Endpoint Group (/api/*)
  → MediatR ISender
  → ValidationBehavior (FluentValidation)
  → Module CQRS Handler → Contract / Module DbContext → SQL Server
```

## 4. Database Schema & ERD (`AttendanceManagementDB`)

```mermaid
erDiagram
    ROLES ||--o{ USERS : "assigns"
    USERS ||--o| EMPLOYEES : "links (UserId)"
    SHIFTS ||--o{ EMPLOYEES : "assigned (ShiftId)"
    EMPLOYEES ||--o{ ATTENDANCE_RECORDS : "logs (EmployeeId)"
    EMPLOYEES ||--o{ LEAVE_REQUESTS : "submits (EmployeeId)"
    USERS ||--o{ LEAVE_REQUESTS : "reviews (ReviewedByUserId)"

    ROLES {
        guid Id PK
        string Name UK "Admin, HR, Employee"
        string Description
        datetime CreatedAt
        datetime UpdatedAt
    }
    USERS {
        guid Id PK
        guid RoleId FK
        string Email UK
        string PasswordHash "PBKDF2 via PasswordHasher"
        bool IsActive
        datetime LastLoginAt
        datetime CreatedAt
        datetime UpdatedAt
    }
    SHIFTS {
        guid Id PK
        string Name UK
        time StartTime
        time EndTime
        int GraceMinutes
        bool IsActive
        datetime CreatedAt
        datetime UpdatedAt
    }
    EMPLOYEES {
        guid Id PK
        guid UserId FK "nullable, filtered UK"
        guid ShiftId FK "nullable, indexed"
        string EmployeeCode UK
        string FirstName
        string LastName
        string Email UK
        string Phone
        string Department "indexed"
        string Designation
        date DateOfJoining
        bool IsActive
        datetime CreatedAt
        datetime UpdatedAt
    }
    HOLIDAYS {
        guid Id PK
        string Name
        date HolidayDate UK
        string Description
        bool IsOptional
        datetime CreatedAt
        datetime UpdatedAt
    }
    ATTENDANCE_RECORDS {
        guid Id PK
        guid EmployeeId "UK with AttendanceDate"
        date AttendanceDate "UK with EmployeeId"
        datetime CheckInTime "nullable"
        datetime CheckOutTime "nullable"
        decimal WorkingHours "decimal(5,2)"
        string Status "Present, Absent, HalfDay, OnLeave"
        bool IsLate
        bool IsEarlyDeparture
        string Remarks
        datetime CreatedAt
        datetime UpdatedAt
    }
    LEAVE_REQUESTS {
        guid Id PK
        guid EmployeeId "composite index"
        string LeaveType "Casual, Sick, Earned, Unpaid"
        date StartDate
        date EndDate
        decimal TotalDays "decimal(5,2)"
        string Reason
        string Status "Pending, Approved, Rejected"
        guid ReviewedByUserId "nullable"
        datetime ReviewedAt "nullable"
        string ReviewRemarks
        datetime CreatedAt
        datetime UpdatedAt
    }
```

### Schema Ownership

| SQL Schema | Owning Module | Tables |
| :--- | :--- | :--- |
| `auth` | `Modules.Auth` | `Roles`, `Users`, `__EFMigrationsHistory` |
| `shifts` | `Modules.Shifts` | `Shifts`, `__EFMigrationsHistory` |
| `holidays` | `Modules.Holidays` | `Holidays`, `__EFMigrationsHistory` |
| `employees` | `Modules.Employees` | `Employees`, `__EFMigrationsHistory` |
| `attendance` | `Modules.Attendance` | `AttendanceRecords`, `__EFMigrationsHistory` |
| `leaves` | `Modules.Leaves` | `LeaveRequests`, `__EFMigrationsHistory` |

## 5. Seeded Reference Data

- **`auth.Roles`:** `Admin`, `HR`, `Employee` (deterministic GUIDs)
- **`shifts.Shifts`:** `General Shift` (`09:00` – `18:00`, `15` min grace)
- **Dev Admin User:** Seeded **only** in `Development` when `Seed:AdminEmail` and `Seed:AdminPassword` are supplied via User Secrets or environment variables.

## 6. Frontend Architecture (`Frontend/attendance-management/src/app/`)

```text
app/
├── core/
│   ├── guards/          # authGuard, guestGuard, roleGuard
│   ├── interceptors/    # authInterceptor (Bearer JWT + 401 redirect)
│   ├── models/          # Typed DTO interfaces
│   └── services/        # AuthService (Signals), ToastService, API services
├── shared/
│   └── components/      # ToastContainerComponent
├── layout/
│   └── main-layout/     # Dark navy sidebar, top navbar, profile dropdown
└── features/            # Lazy-loaded standalone pages
    ├── auth/login/
    ├── dashboard/       # Admin/HR & Employee views
    ├── employees/       # List, Add/Edit Form, Details
    ├── attendance/      # Check-In/Out, Manual Mark, History
    ├── leaves/          # Apply, Pending Approvals, History
    ├── shifts/
    ├── holidays/
    └── reports/         # Daily/Monthly/Employee + Excel & PDF downloads
```
