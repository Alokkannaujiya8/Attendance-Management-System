# Attendance Management System (AMS)

Full-stack HRMS **Attendance Management System** built using **Modular Monolith + Clean Architecture**.

## Tech Stack

- **Backend:** ASP.NET Core Web API (.NET 10), C#, EF Core 10, SQL Server, JWT + RBAC, MediatR 12 (CQRS), FluentValidation, Serilog, ClosedXML (Excel), QuestPDF (PDF), OpenAPI + Swagger UI
- **Frontend:** Angular 20 Standalone Components, TypeScript, Signals, Reactive Forms, Functional Route Guards & HTTP Interceptors, Bootstrap 5, Bootstrap Icons, SCSS

## Repository Structure

```text
Attendance-Management-System/
├── Backend/
│   ├── global.json                       # Pins .NET SDK 10.0.202
│   ├── AttendanceManagement.sln
│   ├── src/
│   │   ├── API/AttendanceManagement.API/ # Single deployable host
│   │   ├── Shared/AttendanceManagement.SharedKernel/
│   │   └── Modules/                      # 1 Class Library per module
│   │       ├── Auth/                     # Schema: auth (Roles, Users)
│   │       ├── Employees/                # Schema: employees (Employees)
│   │       ├── Attendance/               # Schema: attendance (AttendanceRecords)
│   │       ├── Leaves/                   # Schema: leaves (LeaveRequests)
│   │       ├── Shifts/                   # Schema: shifts (Shifts)
│   │       ├── Holidays/                 # Schema: holidays (Holidays)
│   │       ├── Dashboard/                # Contract-only aggregation
│   │       └── Reports/                  # ClosedXML Excel & QuestPDF exports
│   └── tests/AttendanceManagement.UnitTests/
├── Frontend/attendance-management/       # Angular 20 SPA
└── docs/AMS.postman_collection.json      # Postman v2.1 API collection
```

## Local Development Setup (Windows / PowerShell)

### 1. Configure Backend User Secrets (No Hardcoded Credentials)

```powershell
Set-Location "D:\Asp.net core_Project\Attendance-Management-System\Backend\src\API\AttendanceManagement.API"

dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=ALOK\SQLEXPRESS02;Database=AttendanceManagementDB;Trusted_Connection=True;TrustServerCertificate=True;"
dotnet user-secrets set "Jwt:SecretKey" "<STRONG_RANDOM_SECRET_AT_LEAST_32_CHARS>"
dotnet user-secrets set "Jwt:Issuer" "AttendanceManagement.API"
dotnet user-secrets set "Jwt:Audience" "AttendanceManagement.Client"
dotnet user-secrets set "Jwt:ExpiryMinutes" "120"
dotnet user-secrets set "Seed:AdminEmail" "admin@ams.local"
dotnet user-secrets set "Seed:AdminPassword" "<YOUR_STRONG_LOCAL_ADMIN_PASSWORD>"
```

### 2. Apply EF Core Migrations (if setting up a fresh database)

```powershell
Set-Location "D:\Asp.net core_Project\Attendance-Management-System\Backend"
dotnet build AttendanceManagement.sln
dotnet ef database update --context AuthDbContext --project src\Modules\Auth --startup-project src\API\AttendanceManagement.API --no-build
dotnet ef database update --context ShiftsDbContext --project src\Modules\Shifts --startup-project src\API\AttendanceManagement.API --no-build
dotnet ef database update --context HolidaysDbContext --project src\Modules\Holidays --startup-project src\API\AttendanceManagement.API --no-build
dotnet ef database update --context EmployeesDbContext --project src\Modules\Employees --startup-project src\API\AttendanceManagement.API --no-build
dotnet ef database update --context AttendanceDbContext --project src\Modules\Attendance --startup-project src\API\AttendanceManagement.API --no-build
dotnet ef database update --context LeavesDbContext --project src\Modules\Leaves --startup-project src\API\AttendanceManagement.API --no-build
```

### 3. Run Backend & Frontend

**Terminal 1 (API):**
```powershell
Set-Location "D:\Asp.net core_Project\Attendance-Management-System\Backend"
dotnet run --project src\API\AttendanceManagement.API\AttendanceManagement.API.csproj --launch-profile http
```
- Health Check: `http://localhost:5083/health`
- Swagger UI: `http://localhost:5083/swagger`
- OpenAPI JSON: `http://localhost:5083/openapi/v1.json`

**Terminal 2 (Angular):**
```powershell
Set-Location "D:\Asp.net core_Project\Attendance-Management-System\Frontend\attendance-management"
npm install
npm start
```
- App URL: `http://localhost:4200`

## Testing

```powershell
# Backend unit tests (xUnit)
Set-Location "D:\Asp.net core_Project\Attendance-Management-System\Backend"
dotnet test AttendanceManagement.sln

# Frontend unit tests & production build
Set-Location "D:\Asp.net core_Project\Attendance-Management-System\Frontend\attendance-management"
npx ng test --watch=false --browsers=ChromeHeadless
npm run build
```

**Postman:** Import [AMS.postman_collection.json](docs/AMS.postman_collection.json) or link `http://localhost:5083/openapi/v1.json`.

## Production Deployment Checklist

1. Copy `appsettings.Production.example.json` structure and supply all secrets via **environment variables** or a secret vault (`ConnectionStrings__DefaultConnection`, `Jwt__SecretKey`, `Cors__AllowedOrigins__0`).
2. Never enable `Seed:AdminPassword` or Swagger UI in Production (`ASPNETCORE_ENVIRONMENT=Production`).
3. Enforce HTTPS (`UseHttpsRedirection`, TLS cert, HSTS).
4. Run `dotnet publish -c Release` for `AttendanceManagement.API` and `npm run build` for Angular (`dist/attendance-management/browser/`).
5. Periodically audit/patch transitive NuGet packages (`dotnet list package --vulnerable --include-transitive`) and npm packages (`npm audit`).
