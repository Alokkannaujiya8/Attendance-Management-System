namespace AttendanceManagement.API.Endpoints;

public static class EndpointExtensions
{
    public static WebApplication MapApiEndpoints(this WebApplication app)
    {
        app.MapHealthChecks("/health");
        app.MapAuthEndpoints();
        app.MapShiftEndpoints();
        app.MapHolidayEndpoints();
        app.MapEmployeeEndpoints();
        app.MapAttendanceEndpoints();
        app.MapLeaveEndpoints();
        app.MapDashboardEndpoints();
        app.MapReportEndpoints();

        return app;
    }
}
