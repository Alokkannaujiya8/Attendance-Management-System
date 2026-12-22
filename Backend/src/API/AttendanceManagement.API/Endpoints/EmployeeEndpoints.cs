using System.Security.Claims;
using AttendanceManagement.Modules.Auth.Domain;
using AttendanceManagement.Modules.Employees.Application;
using AttendanceManagement.Modules.Employees.Contracts;
using AttendanceManagement.SharedKernel.Common;
using MediatR;

namespace AttendanceManagement.API.Endpoints;

public sealed record CreateEmployeeRequest(
    string EmployeeCode,
    string FirstName,
    string LastName,
    string Email,
    string Phone,
    string Department,
    string Designation,
    DateOnly DateOfJoining,
    Guid? ShiftId,
    string? InitialPassword,
    string? LoginRole);

public sealed record UpdateEmployeeRequest(
    string FirstName,
    string LastName,
    string Email,
    string Phone,
    string Department,
    string Designation,
    DateOnly DateOfJoining,
    Guid? ShiftId,
    bool IsActive);

public sealed record ResetEmployeePasswordRequest(string NewPassword);

public static class EmployeeEndpoints
{
    public static IEndpointRouteBuilder MapEmployeeEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/employees")
            .WithTags("Employees")
            .RequireAuthorization();

        group.MapGet("/", async (
            string? search,
            string? department,
            bool? isActive,
            int page = 1,
            int pageSize = 10,
            ISender sender = null!,
            CancellationToken ct = default) =>
            Results.Ok(await sender.Send(new GetEmployeesQuery(search, department, isActive, page, pageSize), ct)))
        .RequireAuthorization("AdminOrHR")
        .Produces<PagedResult<EmployeeDto>>();

        group.MapGet("/departments", async (ISender sender, CancellationToken ct) =>
            Results.Ok(await sender.Send(new GetDepartmentsQuery(), ct)))
        .RequireAuthorization("AdminOrHR")
        .Produces<IReadOnlyList<string>>();

        group.MapGet("/{id:guid}", async (Guid id, ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
        {
            var employee = await sender.Send(new GetEmployeeByIdQuery(id), ct);

            var role = user.FindFirstValue(ClaimTypes.Role);
            var userIdClaim = user.FindFirstValue(ClaimTypes.NameIdentifier);
            var isPrivileged = role is RoleNames.Admin or RoleNames.HR;

            if (!isPrivileged && (!Guid.TryParse(userIdClaim, out var currentUserId) || employee.UserId != currentUserId))
                return Results.Forbid();

            return Results.Ok(employee);
        })
        .Produces<EmployeeDto>()
        .Produces(StatusCodes.Status403Forbidden)
        .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapGet("/me", async (ClaimsPrincipal user, IEmployeeContract employeeContract, ISender sender, CancellationToken ct) =>
        {
            var userIdClaim = user.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!Guid.TryParse(userIdClaim, out var currentUserId))
                return Results.Unauthorized();

            var summary = await employeeContract.GetByUserIdAsync(currentUserId, ct);
            if (summary is null)
                return Results.NotFound(new { message = "No employee profile is linked to this account." });

            return Results.Ok(await sender.Send(new GetEmployeeByIdQuery(summary.Id), ct));
        })
        .Produces<EmployeeDto>()
        .Produces(StatusCodes.Status404NotFound);

        group.MapPost("/", async (CreateEmployeeRequest request, ISender sender, CancellationToken ct) =>
        {
            var created = await sender.Send(new CreateEmployeeCommand(
                request.EmployeeCode,
                request.FirstName,
                request.LastName,
                request.Email,
                request.Phone,
                request.Department,
                request.Designation,
                request.DateOfJoining,
                request.ShiftId,
                request.InitialPassword,
                request.LoginRole), ct);

            return Results.Created($"/api/employees/{created.Id}", created);
        })
        .RequireAuthorization("AdminOrHR")
        .Produces<EmployeeDto>(StatusCodes.Status201Created)
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapPut("/{id:guid}", async (Guid id, UpdateEmployeeRequest request, ISender sender, CancellationToken ct) =>
        {
            var updated = await sender.Send(new UpdateEmployeeCommand(
                id,
                request.FirstName,
                request.LastName,
                request.Email,
                request.Phone,
                request.Department,
                request.Designation,
                request.DateOfJoining,
                request.ShiftId,
                request.IsActive), ct);

            return Results.Ok(updated);
        })
        .RequireAuthorization("AdminOrHR")
        .Produces<EmployeeDto>()
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .ProducesProblem(StatusCodes.Status404NotFound)
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapDelete("/{id:guid}", async (Guid id, ISender sender, CancellationToken ct) =>
        {
            await sender.Send(new DeleteEmployeeCommand(id), ct);
            return Results.NoContent();
        })
        .RequireAuthorization("AdminOnly")
        .Produces(StatusCodes.Status204NoContent)
        .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapPost("/{id:guid}/reset-password", async (Guid id, ResetEmployeePasswordRequest request, ISender sender, CancellationToken ct) =>
        {
            await sender.Send(new ResetEmployeePasswordCommand(id, request.NewPassword), ct);
            return Results.Ok(new { message = "Password reset successfully." });
        })
        .RequireAuthorization("AdminOnly")
        .Produces(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .ProducesProblem(StatusCodes.Status404NotFound);

        return app;
    }
}
