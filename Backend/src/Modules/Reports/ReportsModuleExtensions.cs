using AttendanceManagement.Modules.Reports.Infrastructure;
using Microsoft.Extensions.DependencyInjection;

namespace AttendanceManagement.Modules.Reports;

public static class ReportsModuleExtensions
{
    public static IServiceCollection AddReportsModule(this IServiceCollection services)
    {
        services.AddSingleton<IReportExportService, ReportExportService>();
        return services;
    }
}
