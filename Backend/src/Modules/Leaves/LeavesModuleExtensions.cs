using AttendanceManagement.Modules.Leaves.Contracts;
using AttendanceManagement.Modules.Leaves.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace AttendanceManagement.Modules.Leaves;

public static class LeavesModuleExtensions
{
    public static IServiceCollection AddLeavesModule(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("ConnectionStrings:DefaultConnection is not configured.");

        services.AddDbContext<LeavesDbContext>(options =>
            options.UseSqlServer(connectionString, sql =>
                sql.MigrationsHistoryTable("__EFMigrationsHistory", LeavesDbContext.Schema)));

        services.AddScoped<ILeaveContract, LeaveContractService>();

        return services;
    }
}
