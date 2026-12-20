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
                sql.MigrationsHistoryTable("__EFMigrationsHistory", ShiftsDbContext.Schema)));

        services.AddScoped<IShiftContract, ShiftContractService>();

        return services;
    }
}
