using AttendanceManagement.Modules.Auth.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace AttendanceManagement.Modules.Auth.Infrastructure;

public static class DevAdminSeeder
{
    public static async Task SeedAdminAsync(IServiceProvider services, IConfiguration configuration)
    {
        var email = configuration["Seed:AdminEmail"];
        var password = configuration["Seed:AdminPassword"];

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            return;

        using var scope = services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AuthDbContext>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHashingService>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DevAdminSeeder");

        var normalizedEmail = email.Trim().ToLowerInvariant();
        if (await dbContext.Users.AnyAsync(u => u.Email == normalizedEmail))
            return;

        var adminRole = await dbContext.Roles.FirstOrDefaultAsync(r => r.Name == RoleNames.Admin);
        if (adminRole is null)
        {
            logger.LogWarning("Admin role not found. Apply Auth migrations before seeding.");
            return;
        }

        var admin = new User
        {
            RoleId = adminRole.Id,
            Email = normalizedEmail,
            IsActive = true
        };
        admin.PasswordHash = passwordHasher.HashPassword(admin, password);

        dbContext.Users.Add(admin);
        await dbContext.SaveChangesAsync();
        logger.LogInformation("Seeded initial Admin user for {Email}", normalizedEmail);
    }
}
