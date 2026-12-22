using System.Text;
using AttendanceManagement.API.Endpoints;
using AttendanceManagement.API.Middleware;
using AttendanceManagement.Modules.Attendance;
using AttendanceManagement.Modules.Auth;
using AttendanceManagement.Modules.Auth.Domain;
using AttendanceManagement.Modules.Auth.Infrastructure;
using AttendanceManagement.Modules.Dashboard;
using AttendanceManagement.Modules.Employees;
using AttendanceManagement.Modules.Holidays;
using AttendanceManagement.Modules.Leaves;
using AttendanceManagement.Modules.Reports;
using AttendanceManagement.Modules.Shifts;
using AttendanceManagement.SharedKernel.Abstractions;
using AttendanceManagement.SharedKernel.Behaviors;
using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Serilog;

const string AngularCorsPolicy = "AllowAngularClient";

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    builder.Host.UseSerilog((context, services, configuration) => configuration
        .ReadFrom.Configuration(context.Configuration)
        .ReadFrom.Services(services)
        .Enrich.FromLogContext()
        .WriteTo.Console()
        .WriteTo.File("logs/ams-.log", rollingInterval: RollingInterval.Day, retainedFileCountLimit: 14));

    var allowedOrigins = builder.Configuration
        .GetSection("Cors:AllowedOrigins")
        .Get<string[]>() ?? [];

    // Shared abstractions & exception handling
    builder.Services.AddSingleton<IDateTimeProvider, SystemDateTimeProvider>();
    builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
    builder.Services.AddProblemDetails();

    // Business modules (Modular Monolith)
    builder.Services.AddAuthModule(builder.Configuration);
    builder.Services.AddEmployeesModule(builder.Configuration);
    builder.Services.AddAttendanceModule(builder.Configuration);
    builder.Services.AddLeavesModule(builder.Configuration);
    builder.Services.AddShiftsModule(builder.Configuration);
    builder.Services.AddHolidaysModule(builder.Configuration);
    builder.Services.AddDashboardModule();
    builder.Services.AddReportsModule();

    // CQRS (MediatR) + FluentValidation pipeline
    var moduleAssemblies = new[]
    {
        typeof(AuthModuleExtensions).Assembly,
        typeof(EmployeesModuleExtensions).Assembly,
        typeof(AttendanceModuleExtensions).Assembly,
        typeof(LeavesModuleExtensions).Assembly,
        typeof(ShiftsModuleExtensions).Assembly,
        typeof(HolidaysModuleExtensions).Assembly,
        typeof(DashboardModuleExtensions).Assembly,
        typeof(ReportsModuleExtensions).Assembly
    };

    builder.Services.AddMediatR(cfg =>
    {
        cfg.RegisterServicesFromAssemblies(moduleAssemblies);
        cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));
    });
    builder.Services.AddValidatorsFromAssemblies(moduleAssemblies);

    // JWT Authentication
    var jwtSection = builder.Configuration.GetSection(JwtOptions.SectionName);
    var jwtIssuer = jwtSection["Issuer"] ?? throw new InvalidOperationException("Jwt:Issuer is not configured.");
    var jwtAudience = jwtSection["Audience"] ?? throw new InvalidOperationException("Jwt:Audience is not configured.");
    var jwtSecretKey = jwtSection["SecretKey"];

    if (string.IsNullOrWhiteSpace(jwtSecretKey) || jwtSecretKey.Length < 32)
        throw new InvalidOperationException("Jwt:SecretKey must be configured via User Secrets or environment variables (minimum 32 characters).");

    builder.Services
        .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = jwtIssuer,
                ValidAudience = jwtAudience,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecretKey)),
                ClockSkew = TimeSpan.Zero
            };
        });

    // Role-Based Authorization Policies
    builder.Services.AddAuthorizationBuilder()
        .AddPolicy("AdminOnly", policy => policy.RequireRole(RoleNames.Admin))
        .AddPolicy("AdminOrHR", policy => policy.RequireRole(RoleNames.Admin, RoleNames.HR))
        .AddPolicy("AuthenticatedUser", policy => policy.RequireAuthenticatedUser());

    // OpenAPI + CORS + Health Checks
    builder.Services.AddOpenApi();

    builder.Services.AddCors(options =>
    {
        options.AddPolicy(AngularCorsPolicy, policy =>
        {
            if (allowedOrigins.Length > 0)
            {
                policy.WithOrigins(allowedOrigins)
                      .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                      .WithHeaders("Content-Type", "Authorization", "Accept", "X-Requested-With");
            }
        });
    });

    builder.Services.AddHealthChecks();

    var app = builder.Build();

    app.UseSerilogRequestLogging();
    app.UseExceptionHandler();

    if (app.Environment.IsDevelopment())
    {
        app.MapOpenApi();
        app.UseSwaggerUI(options =>
        {
            options.SwaggerEndpoint("/openapi/v1.json", "Attendance Management API v1");
            options.RoutePrefix = "swagger";
        });

        await DevAdminSeeder.SeedAdminAsync(app.Services, app.Configuration);
    }

    if (!app.Environment.IsDevelopment())
    {
        app.UseHttpsRedirection();
    }
    app.UseCors(AngularCorsPolicy);
    app.UseAuthentication();
    app.UseAuthorization();

    app.MapHealthChecks("/health");
    app.MapAuthEndpoints();
    app.MapShiftEndpoints();
    app.MapHolidayEndpoints();
    app.MapEmployeeEndpoints();
    app.MapAttendanceEndpoints();
    app.MapLeaveEndpoints();
    app.MapDashboardEndpoints();
    app.MapReportEndpoints();

    await app.RunAsync();
}
catch (Exception ex) when (ex is not HostAbortedException)
{
    Log.Fatal(ex, "AttendanceManagement.API terminated unexpectedly.");
}
finally
{
    await Log.CloseAndFlushAsync();
}
