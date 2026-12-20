using AttendanceManagement.Modules.Holidays.Application;
using AttendanceManagement.Modules.Holidays.Contracts;
using MediatR;

namespace AttendanceManagement.API.Endpoints;

public sealed record CreateHolidayRequest(string Name, DateOnly HolidayDate, string? Description, bool IsOptional);

public static class HolidayEndpoints
{
    public static IEndpointRouteBuilder MapHolidayEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/holidays")
            .WithTags("Holidays")
            .RequireAuthorization();

        group.MapGet("/", async (int? year, ISender sender, CancellationToken ct) =>
            Results.Ok(await sender.Send(new GetHolidaysQuery(year), ct)))
        .Produces<IReadOnlyList<HolidayDto>>();

        group.MapPost("/", async (CreateHolidayRequest request, ISender sender, CancellationToken ct) =>
        {
            var created = await sender.Send(
                new CreateHolidayCommand(request.Name, request.HolidayDate, request.Description, request.IsOptional), ct);
            return Results.Created($"/api/holidays/{created.Id}", created);
        })
        .RequireAuthorization("AdminOrHR")
        .Produces<HolidayDto>(StatusCodes.Status201Created)
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapDelete("/{id:guid}", async (Guid id, ISender sender, CancellationToken ct) =>
        {
            await sender.Send(new DeleteHolidayCommand(id), ct);
            return Results.NoContent();
        })
        .RequireAuthorization("AdminOrHR")
        .Produces(StatusCodes.Status204NoContent)
        .ProducesProblem(StatusCodes.Status404NotFound);

        return app;
    }
}
