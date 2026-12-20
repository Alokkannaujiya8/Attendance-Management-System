using AttendanceManagement.Modules.Holidays.Contracts;
using AttendanceManagement.Modules.Holidays.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace AttendanceManagement.Modules.Holidays;

public static class HolidaysModuleExtensions
{
    public static IServiceCollection AddHolidaysModule(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("ConnectionStrings:DefaultConnection is not configured.");

        services.AddDbContext<HolidaysDbContext>(options =>
            options.UseSqlServer(connectionString, sql =>
                sql.MigrationsHistoryTable("__EFMigrationsHistory", HolidaysDbContext.Schema)));

        services.AddScoped<IHolidayContract, HolidayContractService>();

        return services;
    }
}
