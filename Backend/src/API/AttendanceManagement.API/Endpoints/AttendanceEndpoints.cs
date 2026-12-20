using System.Security.Claims;
using AttendanceManagement.Modules.Attendance.Application;
using AttendanceManagement.Modules.Attendance.Contracts;
using AttendanceManagement.Modules.Attendance.Domain;
using AttendanceManagement.Modules.Auth.Domain;
using AttendanceManagement.Modules.Employees.Contracts;
using AttendanceManagement.SharedKernel.Common;
using MediatR;

namespace AttendanceManagement.API.Endpoints;

public sealed record CheckInOutRequest(string? Remarks);
public sealed record MarkAttendanceRequest(
    Guid EmployeeId,
    DateOnly AttendanceDate,
    AttendanceStatus Status,
    DateTime? CheckInTime,
    DateTime? CheckOutTime,
    string? Remarks);

public static class AttendanceEndpoints
{
    public static IEndpointRouteBuilder MapAttendanceEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/attendance")
            .WithTags("Attendance")
            .RequireAuthorization();

        group.MapPost("/check-in", async (
            CheckInOutRequest? request,
            ClaimsPrincipal user,
            IEmployeeContract employeeContract,
            ISender sender,
            CancellationToken ct) =>
        {
            var employee = await ResolveEmployeeAsync(user, employeeContract, ct);
            if (employee is null)
                return Results.BadRequest(new { message = "No employee profile linked to this user account." });

            return Results.Ok(await sender.Send(new CheckInCommand(employee.Id, request?.Remarks), ct));
        })
        .Produces<AttendanceRecordDto>()
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapPost("/check-out", async (
            CheckInOutRequest? request,
            ClaimsPrincipal user,
            IEmployeeContract employeeContract,
            ISender sender,
            CancellationToken ct) =>
        {
            var employee = await ResolveEmployeeAsync(user, employeeContract, ct);
            if (employee is null)
                return Results.BadRequest(new { message = "No employee profile linked to this user account." });

            return Results.Ok(await sender.Send(new CheckOutCommand(employee.Id, request?.Remarks), ct));
        })
        .Produces<AttendanceRecordDto>()
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapGet("/today", async (
            ClaimsPrincipal user,
            IEmployeeContract employeeContract,
            ISender sender,
            CancellationToken ct) =>
        {
            var employee = await ResolveEmployeeAsync(user, employeeContract, ct);
            if (employee is null)
                return Results.Ok(null);

            return Results.Ok(await sender.Send(new GetTodayAttendanceQuery(employee.Id), ct));
        })
        .Produces<AttendanceRecordDto?>();

        group.MapPost("/mark", async (MarkAttendanceRequest request, ISender sender, CancellationToken ct) =>
        {
            var created = await sender.Send(new MarkAttendanceCommand(
                request.EmployeeId,
                request.AttendanceDate,
                request.Status,
                request.CheckInTime,
                request.CheckOutTime,
                request.Remarks), ct);
            return Results.Created($"/api/attendance/{created.Id}", created);
        })
        .RequireAuthorization("AdminOrHR")
        .Produces<AttendanceRecordDto>(StatusCodes.Status201Created)
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapGet("/history", async (
            Guid? employeeId,
            DateOnly? fromDate,
            DateOnly? toDate,
            AttendanceStatus? status,
            int page = 1,
            int pageSize = 15,
            ClaimsPrincipal user = null!,
            IEmployeeContract employeeContract = null!,
            ISender sender = null!,
            CancellationToken ct = default) =>
        {
            var isPrivileged = user.FindFirstValue(ClaimTypes.Role) is RoleNames.Admin or RoleNames.HR;
            var scopedEmployeeId = employeeId;

            if (!isPrivileged)
            {
                var own = await ResolveEmployeeAsync(user, employeeContract, ct);
                if (own is null)
                    return Results.Ok(new PagedResult<AttendanceRecordDto>([], 0, page, pageSize));
                scopedEmployeeId = own.Id;
            }

            return Results.Ok(await sender.Send(
                new GetAttendanceHistoryQuery(scopedEmployeeId, fromDate, toDate, status, page, pageSize), ct));
        })
        .Produces<PagedResult<AttendanceRecordDto>>();

        group.MapGet("/monthly", async (
            Guid? employeeId,
            int year,
            int month,
            ClaimsPrincipal user,
            IEmployeeContract employeeContract,
            ISender sender,
            CancellationToken ct) =>
        {
            var isPrivileged = user.FindFirstValue(ClaimTypes.Role) is RoleNames.Admin or RoleNames.HR;
            Guid targetId;

            if (isPrivileged && employeeId.HasValue)
            {
                targetId = employeeId.Value;
            }
            else
            {
                var own = await ResolveEmployeeAsync(user, employeeContract, ct);
                if (own is null)
                    return Results.BadRequest(new { message = "No employee profile linked to this account." });
                targetId = own.Id;
            }

            return Results.Ok(await sender.Send(new GetMonthlyAttendanceQuery(targetId, year, month), ct));
        })
        .Produces<MonthlyAttendanceSummaryDto>();

        return app;
    }

    private static async Task<EmployeeSummaryDto?> ResolveEmployeeAsync(
        ClaimsPrincipal user,
        IEmployeeContract employeeContract,
        CancellationToken ct)
    {
        var claim = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(claim, out var userId)
            ? await employeeContract.GetByUserIdAsync(userId, ct)
            : null;
    }
}
