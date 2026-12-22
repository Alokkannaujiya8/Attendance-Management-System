using AttendanceManagement.API.Middleware;
using AttendanceManagement.SharedKernel.Abstractions;
using Serilog;

namespace AttendanceManagement.API.Extensions;

public static class ApiSetupExtensions
{
    private const string AngularCorsPolicy = "AllowAngularClient";

    public static IServiceCollection AddApiInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var allowedOrigins = configuration
            .GetSection("Cors:AllowedOrigins")
            .Get<string[]>() ?? [];

        // Shared abstractions & exception handling
        services.AddSingleton<IDateTimeProvider, SystemDateTimeProvider>();
        services.AddExceptionHandler<GlobalExceptionHandler>();
        services.AddProblemDetails();

        // OpenAPI + CORS + Health Checks
        services.AddOpenApi();

        services.AddCors(options =>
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

        services.AddHealthChecks();

        return services;
    }

    public static WebApplication UseApiPipeline(this WebApplication app)
    {
        app.UseSerilogRequestLogging();
        app.UseExceptionHandler();

        if (app.Environment.IsDevelopment())
        {
            app.UseDeveloperTools();
        }
        else
        {
            app.UseHttpsRedirection();
        }

        app.UseCors(AngularCorsPolicy);
        app.UseAuthentication();
        app.UseAuthorization();

        return app;
    }

    public static WebApplication UseDeveloperTools(this WebApplication app)
    {
        app.MapOpenApi();
        app.UseSwaggerUI(options =>
        {
            options.SwaggerEndpoint("/openapi/v1.json", "Attendance Management API v1");
            options.RoutePrefix = "swagger";
        });

        return app;
    }
}
