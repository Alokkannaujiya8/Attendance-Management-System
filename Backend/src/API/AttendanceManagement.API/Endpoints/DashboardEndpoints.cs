using System.Security.Claims;
using AttendanceManagement.Modules.Dashboard.Application;
using AttendanceManagement.Modules.Dashboard.Contracts;
using MediatR;

namespace AttendanceManagement.API.Endpoints;

public static class DashboardEndpoints
{
    public static IEndpointRouteBuilder MapDashboardEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/dashboard")
            .WithTags("Dashboard")
            .RequireAuthorization();

        group.MapGet("/admin", async (ISender sender, CancellationToken ct) =>
            Results.Ok(await sender.Send(new GetAdminDashboardQuery(), ct)))
        .RequireAuthorization("AdminOrHR")
        .Produces<AdminDashboardDto>();

        group.MapGet("/hr", async (ISender sender, CancellationToken ct) =>
            Results.Ok(await sender.Send(new GetAdminDashboardQuery(), ct)))
        .RequireAuthorization("AdminOrHR")
        .Produces<AdminDashboardDto>();

        group.MapGet("/employee", async (ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
        {
            var claim = user.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!Guid.TryParse(claim, out var userId))
                return Results.Unauthorized();

            var dto = await sender.Send(new GetEmployeeDashboardQuery(userId), ct);
            return dto is null
                ? Results.NotFound(new { message = "No employee profile linked to this account." })
                : Results.Ok(dto);
        })
        .Produces<EmployeeDashboardDto>()
        .Produces(StatusCodes.Status404NotFound);

        return app;
    }
}
