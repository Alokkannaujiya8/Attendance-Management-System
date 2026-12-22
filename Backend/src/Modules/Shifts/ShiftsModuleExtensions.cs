using AttendanceManagement.Modules.Shifts.Contracts;
using AttendanceManagement.Modules.Shifts.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace AttendanceManagement.Modules.Shifts;

public static class ShiftsModuleExtensions
{
    public static IServiceCollection AddShiftsModule(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("ConnectionStrings:DefaultConnection is not configured.");

        services.AddDbContext<ShiftsDbContext>(options =>
            options.UseSqlServer(connectionString, sql =>
            {
                sql.MigrationsHistoryTable("__EFMigrationsHistory", ShiftsDbContext.Schema);
                sql.EnableRetryOnFailure(maxRetryCount: 3, maxRetryDelay: TimeSpan.FromSeconds(5), errorNumbersToAdd: [-2]);
            }));

        services.AddScoped<IShiftContract, ShiftContractService>();

        return services;
    }
}
