using AttendanceManagement.Modules.Shifts.Application;
using AttendanceManagement.Modules.Shifts.Contracts;
using MediatR;

namespace AttendanceManagement.API.Endpoints;

public sealed record CreateShiftRequest(string Name, TimeOnly StartTime, TimeOnly EndTime, int GraceMinutes);
public sealed record UpdateShiftRequest(string Name, TimeOnly StartTime, TimeOnly EndTime, int GraceMinutes, bool IsActive);

public static class ShiftEndpoints
{
    public static IEndpointRouteBuilder MapShiftEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/shifts")
            .WithTags("Shifts")
            .RequireAuthorization();

        group.MapGet("/", async (bool? activeOnly, ISender sender, CancellationToken ct) =>
            Results.Ok(await sender.Send(new GetShiftsQuery(activeOnly ?? false), ct)))
        .Produces<IReadOnlyList<ShiftDto>>();

        group.MapPost("/", async (CreateShiftRequest request, ISender sender, CancellationToken ct) =>
        {
            var created = await sender.Send(
                new CreateShiftCommand(request.Name, request.StartTime, request.EndTime, request.GraceMinutes), ct);
            return Results.Created($"/api/shifts/{created.Id}", created);
        })
        .RequireAuthorization("AdminOrHR")
        .Produces<ShiftDto>(StatusCodes.Status201Created)
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapPut("/{id:guid}", async (Guid id, UpdateShiftRequest request, ISender sender, CancellationToken ct) =>
        {
            var updated = await sender.Send(
                new UpdateShiftCommand(id, request.Name, request.StartTime, request.EndTime, request.GraceMinutes, request.IsActive), ct);
            return Results.Ok(updated);
        })
        .RequireAuthorization("AdminOrHR")
        .Produces<ShiftDto>()
        .ProducesProblem(StatusCodes.Status404NotFound)
        .ProducesProblem(StatusCodes.Status409Conflict);

        return app;
    }
}
