# Attendance Management System (AMS) — Deployment & Migration Runbook

## 1. Prerequisites

- **.NET 10 Runtime / Hosting Bundle** (`net10.0`, SDK `10.0.202` for builds)
- **SQL Server 2019 / 2022+** (local dev uses `ALOK\SQLEXPRESS02`)
- **Node.js 24+** & **npm 11+** (only on build machine for Angular)
- **Reverse Proxy / Web Server:** IIS (with ASP.NET Core Hosting Bundle), Nginx, or cloud App Service

## 2. Production Configuration (Environment Variables)

Use `Backend/src/API/AttendanceManagement.API/appsettings.Production.example.json` as the schema reference. **Never commit real secrets to Git.**

| Environment Variable | Required | Description |
| :--- | :---: | :--- |
| `ASPNETCORE_ENVIRONMENT` | Yes | Set to `Production` (disables Swagger UI & dev admin seeder) |
| `AllowedHosts` | Yes | e.g., `api.yourdomain.com` |
| `ConnectionStrings__DefaultConnection` | Yes | Production SQL Server connection string |
| `Jwt__Issuer` | Yes | Token issuer (`AttendanceManagement.API`) |
| `Jwt__Audience` | Yes | Token audience (`AttendanceManagement.Client`) |
| `Jwt__SecretKey` | Yes | Cryptographically random secret, **minimum 32 characters** |
| `Jwt__ExpiryMinutes` | No | Default `60`–`120` |
| `Cors__AllowedOrigins__0` | Yes | Exact frontend HTTPS origin (e.g., `https://app.yourdomain.com`) |

> **Important:** `Cors:AllowedOrigins` defaults to an empty array in `appsettings.json` (fail-closed). Leaving it empty blocks all cross-origin browser requests.

## 3. SQL Server Migration Runbook

Always back up `AttendanceManagementDB` **before** applying migrations in staging/production.

```powershell
Set-Location "D:\Asp.net core_Project\Attendance-Management-System\Backend"

# Build once in Release mode
dotnet build AttendanceManagement.sln -c Release

# Apply per-module migrations (order: foundation → dependent)
dotnet ef database update --context AuthDbContext --project src\Modules\Auth --startup-project src\API\AttendanceManagement.API --configuration Release --no-build
dotnet ef database update --context ShiftsDbContext --project src\Modules\Shifts --startup-project src\API\AttendanceManagement.API --configuration Release --no-build
dotnet ef database update --context HolidaysDbContext --project src\Modules\Holidays --startup-project src\API\AttendanceManagement.API --configuration Release --no-build
dotnet ef database update --context EmployeesDbContext --project src\Modules\Employees --startup-project src\API\AttendanceManagement.API --configuration Release --no-build
dotnet ef database update --context AttendanceDbContext --project src\Modules\Attendance --startup-project src\API\AttendanceManagement.API --configuration Release --no-build
dotnet ef database update --context LeavesDbContext --project src\Modules\Leaves --startup-project src\API\AttendanceManagement.API --configuration Release --no-build
```

### Generate Idempotent SQL Scripts (For DBA-Managed Production)

```powershell
dotnet ef migrations script --idempotent --context AttendanceDbContext --project src\Modules\Attendance --startup-project src\API\AttendanceManagement.API -o attendance.sql
```

### Post-Migration Verification (`sqlcmd`)

```powershell
sqlcmd -S "<SERVER>" -d "AttendanceManagementDB" -I -E -W -Q "SELECT TABLE_SCHEMA, TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME <> '__EFMigrationsHistory' ORDER BY TABLE_SCHEMA, TABLE_NAME;"
```

Expected: **7 business tables** across 6 schemas (`attendance`, `auth`, `employees`, `holidays`, `leaves`, `shifts`).

> **SQL Server Tip:** When running manual `DELETE`/`UPDATE` scripts via `sqlcmd` against `employees.Employees`, always pass **`-I`** (`QUOTED_IDENTIFIER ON`) because `IX_Employees_UserId` is a filtered unique index.

## 4. Build & Publish Artifacts

### Backend API

```powershell
Set-Location "D:\Asp.net core_Project\Attendance-Management-System\Backend"
dotnet test AttendanceManagement.sln
dotnet publish src\API\AttendanceManagement.API\AttendanceManagement.API.csproj -c Release -o ..\publish\api
```

### Frontend Angular SPA

1. Update `Frontend/attendance-management/src/environments/environment.ts` with the production API base URL (e.g., `https://api.yourdomain.com`) — **do not hardcode `localhost`**.
2. Build static production assets:

```powershell
Set-Location "D:\Asp.net core_Project\Attendance-Management-System\Frontend\attendance-management"
npx ng test --watch=false --browsers=ChromeHeadless
npm run build
```

Deploy contents of `dist/attendance-management/browser/` to IIS, Nginx, Azure Static Web Apps, or CDN. Configure SPA fallback rewrite to `index.html` for deep links (`/dashboard`, `/employees`, `/attendance`, `/leaves`, `/reports`).

## 5. Smoke Test Checklist (After Deploy)

- [ ] `GET /health` returns **`200 OK`** (`Healthy`)
- [ ] `GET /swagger` is **disabled** (`404`) when `ASPNETCORE_ENVIRONMENT=Production`
- [ ] `POST /api/auth/login` issues valid JWT for a seeded Admin account
- [ ] `GET /api/auth/me` returns `401` without token and `200` with valid Bearer token
- [ ] Browser from production frontend origin passes CORS preflight; unknown origins are rejected
- [ ] `GET /api/reports/export/excel` and `/export/pdf` return valid `.xlsx` and `.pdf` files
- [ ] Rolling Serilog logs are written to `logs/ams-YYYYMMDD.log` with write permissions verified

## 6. Security & Maintenance Checklist

- [ ] All NuGet builds report **`0 Warning(s), 0 Error(s)`** (patched pins: `System.Security.Cryptography.Pkcs 10.0.16`, `Microsoft.Bcl.Cryptography 10.0.16`, `System.Text.Json 11.0.1`)
- [ ] Run `dotnet list package --vulnerable --include-transitive` and `npm audit` periodically
- [ ] Rotate `Jwt__SecretKey` on suspected compromise (invalidates all existing tokens immediately)
- [ ] Schedule automated SQL Server full + differential backups and test restores
- [ ] Remove any temporary test accounts before opening the system to users
