using AttendanceManagement.Modules.Attendance;
using AttendanceManagement.Modules.Auth;
using AttendanceManagement.Modules.Dashboard;
using AttendanceManagement.Modules.Employees;
using AttendanceManagement.Modules.Holidays;
using AttendanceManagement.Modules.Leaves;
using AttendanceManagement.Modules.Reports;
using AttendanceManagement.Modules.Shifts;
using AttendanceManagement.SharedKernel.Behaviors;
using FluentValidation;

namespace AttendanceManagement.API.Extensions;

public static class ModuleRegistrationExtensions
{
    public static IServiceCollection AddApplicationModules(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddAuthModule(configuration);
        services.AddEmployeesModule(configuration);
        services.AddAttendanceModule(configuration);
        services.AddLeavesModule(configuration);
        services.AddShiftsModule(configuration);
        services.AddHolidaysModule(configuration);
        services.AddDashboardModule();
        services.AddReportsModule();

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

        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssemblies(moduleAssemblies);
            cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));
        });
        services.AddValidatorsFromAssemblies(moduleAssemblies);

        return services;
    }
}
