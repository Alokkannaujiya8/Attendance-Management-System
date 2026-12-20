using AttendanceManagement.Modules.Reports.Application;
using AttendanceManagement.Modules.Reports.Contracts;
using AttendanceManagement.SharedKernel.Abstractions;
using MediatR;

namespace AttendanceManagement.API.Endpoints;

public static class ReportEndpoints
{
    public static IEndpointRouteBuilder MapReportEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/reports")
            .WithTags("Reports")
            .RequireAuthorization("AdminOrHR");

        group.MapGet("/daily", async (
            DateOnly? date,
            string? department,
            IDateTimeProvider clock,
            ISender sender,
            CancellationToken ct) =>
        {
            var d = date ?? clock.Today;
            return Results.Ok(await sender.Send(
                new GetAttendanceReportQuery(d, d, null, department, $"Daily Attendance Report ({d:yyyy-MM-dd})"), ct));
        })
        .Produces<AttendanceReportDto>();

        group.MapGet("/monthly", async (
            int year,
            int month,
            string? department,
            ISender sender,
            CancellationToken ct) =>
        {
            var from = new DateOnly(year, month, 1);
            var to = from.AddMonths(1).AddDays(-1);
            return Results.Ok(await sender.Send(
                new GetAttendanceReportQuery(from, to, null, department, $"Monthly Attendance Report ({from:MMMM yyyy})"), ct));
        })
        .Produces<AttendanceReportDto>();

        group.MapGet("/employee/{employeeId:guid}", async (
            Guid employeeId,
            DateOnly fromDate,
            DateOnly toDate,
            ISender sender,
            CancellationToken ct) =>
            Results.Ok(await sender.Send(
                new GetAttendanceReportQuery(fromDate, toDate, employeeId, null, null), ct)))
        .Produces<AttendanceReportDto>();

        group.MapGet("/export/excel", async (
            DateOnly fromDate,
            DateOnly toDate,
            Guid? employeeId,
            string? department,
            ISender sender,
            CancellationToken ct) =>
        {
            var file = await sender.Send(new ExportReportExcelQuery(fromDate, toDate, employeeId, department), ct);
            return Results.File(file.Content, file.ContentType, file.FileName);
        });

        group.MapGet("/export/pdf", async (
            DateOnly fromDate,
            DateOnly toDate,
            Guid? employeeId,
            string? department,
            ISender sender,
            CancellationToken ct) =>
        {
            var file = await sender.Send(new ExportReportPdfQuery(fromDate, toDate, employeeId, department), ct);
            return Results.File(file.Content, file.ContentType, file.FileName);
        });

        return app;
    }
}
