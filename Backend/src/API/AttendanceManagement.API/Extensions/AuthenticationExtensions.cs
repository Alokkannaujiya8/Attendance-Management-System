using System.Text;
using AttendanceManagement.Modules.Auth.Domain;
using AttendanceManagement.Modules.Auth.Infrastructure;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

namespace AttendanceManagement.API.Extensions;

public static class AuthenticationExtensions
{
    public static IServiceCollection AddJwtAuthentication(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var jwtSection = configuration.GetSection(JwtOptions.SectionName);
        var jwtIssuer = jwtSection["Issuer"]
            ?? throw new InvalidOperationException("Jwt:Issuer is not configured.");
        var jwtAudience = jwtSection["Audience"]
            ?? throw new InvalidOperationException("Jwt:Audience is not configured.");
        var jwtSecretKey = jwtSection["SecretKey"];

        if (string.IsNullOrWhiteSpace(jwtSecretKey) || jwtSecretKey.Length < 32)
            throw new InvalidOperationException(
                "Jwt:SecretKey must be configured via User Secrets or environment variables (minimum 32 characters).");

        services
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
        services.AddAuthorizationBuilder()
            .AddPolicy("AdminOnly", policy => policy.RequireRole(RoleNames.Admin))
            .AddPolicy("AdminOrHR", policy => policy.RequireRole(RoleNames.Admin, RoleNames.HR))
            .AddPolicy("AuthenticatedUser", policy => policy.RequireAuthenticatedUser());

        return services;
    }
}
