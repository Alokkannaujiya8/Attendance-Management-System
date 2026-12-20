using System.Security.Claims;
using AttendanceManagement.Modules.Employees.Contracts;
using AttendanceManagement.Modules.Leaves.Application;
using AttendanceManagement.Modules.Leaves.Contracts;
using AttendanceManagement.Modules.Leaves.Domain;
using AttendanceManagement.SharedKernel.Common;
using MediatR;

namespace AttendanceManagement.API.Endpoints;

public sealed record ApplyLeaveRequest(LeaveType LeaveType, DateOnly StartDate, DateOnly EndDate, string Reason);
public sealed record ReviewLeaveRequest(string? Remarks);

public static class LeaveEndpoints
{
    public static IEndpointRouteBuilder MapLeaveEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/leaves")
            .WithTags("Leaves")
            .RequireAuthorization();

        group.MapPost("/apply", async (
            ApplyLeaveRequest request,
            ClaimsPrincipal user,
            IEmployeeContract employeeContract,
            ISender sender,
            CancellationToken ct) =>
        {
            var userIdClaim = user.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!Guid.TryParse(userIdClaim, out var userId))
                return Results.Unauthorized();

            var employee = await employeeContract.GetByUserIdAsync(userId, ct);
            if (employee is null)
                return Results.BadRequest(new { message = "No employee profile linked to this account." });

            var created = await sender.Send(
                new ApplyLeaveCommand(employee.Id, request.LeaveType, request.StartDate, request.EndDate, request.Reason), ct);
            return Results.Created($"/api/leaves/{created.Id}", created);
        })
        .Produces<LeaveRequestDto>(StatusCodes.Status201Created)
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapGet("/my", async (
            int page = 1,
            int pageSize = 15,
            ClaimsPrincipal user = null!,
            IEmployeeContract employeeContract = null!,
            ISender sender = null!,
            CancellationToken ct = default) =>
        {
            var userIdClaim = user.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!Guid.TryParse(userIdClaim, out var userId))
                return Results.Unauthorized();

            var employee = await employeeContract.GetByUserIdAsync(userId, ct);
            if (employee is null)
                return Results.Ok(new PagedResult<LeaveRequestDto>([], 0, page, pageSize));

            return Results.Ok(await sender.Send(new GetLeaveRequestsQuery(employee.Id, null, page, pageSize), ct));
        })
        .Produces<PagedResult<LeaveRequestDto>>();

        group.MapGet("/pending", async (
            int page = 1,
            int pageSize = 20,
            ISender sender = null!,
            CancellationToken ct = default) =>
            Results.Ok(await sender.Send(new GetLeaveRequestsQuery(null, LeaveStatus.Pending, page, pageSize), ct)))
        .RequireAuthorization("AdminOrHR")
        .Produces<PagedResult<LeaveRequestDto>>();

        group.MapGet("/", async (
            Guid? employeeId,
            LeaveStatus? status,
            int page = 1,
            int pageSize = 15,
            ISender sender = null!,
            CancellationToken ct = default) =>
            Results.Ok(await sender.Send(new GetLeaveRequestsQuery(employeeId, status, page, pageSize), ct)))
        .RequireAuthorization("AdminOrHR")
        .Produces<PagedResult<LeaveRequestDto>>();

        group.MapPost("/{id:guid}/approve", async (
            Guid id,
            ReviewLeaveRequest? request,
            ClaimsPrincipal user,
            ISender sender,
            CancellationToken ct) =>
        {
            var userIdClaim = user.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!Guid.TryParse(userIdClaim, out var reviewerId))
                return Results.Unauthorized();

            return Results.Ok(await sender.Send(new ReviewLeaveCommand(id, true, reviewerId, request?.Remarks), ct));
        })
        .RequireAuthorization("AdminOrHR")
        .Produces<LeaveRequestDto>()
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapPost("/{id:guid}/reject", async (
            Guid id,
            ReviewLeaveRequest? request,
            ClaimsPrincipal user,
            ISender sender,
            CancellationToken ct) =>
        {
            var userIdClaim = user.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!Guid.TryParse(userIdClaim, out var reviewerId))
                return Results.Unauthorized();

            return Results.Ok(await sender.Send(new ReviewLeaveCommand(id, false, reviewerId, request?.Remarks), ct));
        })
        .RequireAuthorization("AdminOrHR")
        .Produces<LeaveRequestDto>()
        .ProducesProblem(StatusCodes.Status409Conflict);

        return app;
    }
}
