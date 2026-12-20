using AttendanceManagement.Modules.Attendance.Contracts;
using AttendanceManagement.Modules.Employees.Contracts;
using AttendanceManagement.Modules.Reports.Contracts;
using AttendanceManagement.Modules.Reports.Infrastructure;
using MediatR;

namespace AttendanceManagement.Modules.Reports.Application;

public sealed record GetAttendanceReportQuery(
    DateOnly FromDate,
    DateOnly ToDate,
    Guid? EmployeeId = null,
    string? Department = null,
    string? Title = null) : IRequest<AttendanceReportDto>;

public sealed class GetAttendanceReportQueryHandler(
    IAttendanceContract attendanceContract,
    IEmployeeContract employeeContract) : IRequestHandler<GetAttendanceReportQuery, AttendanceReportDto>
{
    public async Task<AttendanceReportDto> Handle(GetAttendanceReportQuery request, CancellationToken cancellationToken)
    {
        var records = await attendanceContract.GetRecordsInRangeAsync(
            request.FromDate, request.ToDate, request.EmployeeId, cancellationToken);

        if (!string.IsNullOrWhiteSpace(request.Department))
        {
            var dept = request.Department.Trim();
            records = records.Where(r => r.Department.Equals(dept, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        string title = request.Title ?? "Attendance Report";
        if (request.EmployeeId.HasValue)
        {
            var emp = await employeeContract.GetByIdAsync(request.EmployeeId.Value, cancellationToken);
            if (emp is not null)
                title = $"Attendance Report — {emp.FullName} ({emp.EmployeeCode})";
        }

        return new AttendanceReportDto(
            title,
            request.FromDate,
            request.ToDate,
            records.Count,
            records.Count(r => r.Status == "Present"),
            records.Count(r => r.Status == "Absent"),
            records.Count(r => r.Status == "HalfDay"),
            records.Count(r => r.Status == "OnLeave"),
            records.Count(r => r.IsLate),
            records.Sum(r => r.WorkingHours),
            records);
    }
}

public sealed record ExportReportExcelQuery(
    DateOnly FromDate,
    DateOnly ToDate,
    Guid? EmployeeId = null,
    string? Department = null) : IRequest<ReportFileDto>;

public sealed class ExportReportExcelQueryHandler(
    ISender sender,
    IReportExportService exportService) : IRequestHandler<ExportReportExcelQuery, ReportFileDto>
{
    public async Task<ReportFileDto> Handle(ExportReportExcelQuery request, CancellationToken cancellationToken)
    {
        var report = await sender.Send(
            new GetAttendanceReportQuery(request.FromDate, request.ToDate, request.EmployeeId, request.Department),
            cancellationToken);

        var bytes = exportService.GenerateExcel(report);
        var fileName = $"Attendance_{request.FromDate:yyyyMMdd}_{request.ToDate:yyyyMMdd}.xlsx";
        return new ReportFileDto(bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fileName);
    }
}

public sealed record ExportReportPdfQuery(
    DateOnly FromDate,
    DateOnly ToDate,
    Guid? EmployeeId = null,
    string? Department = null) : IRequest<ReportFileDto>;

public sealed class ExportReportPdfQueryHandler(
    ISender sender,
    IReportExportService exportService) : IRequestHandler<ExportReportPdfQuery, ReportFileDto>
{
    public async Task<ReportFileDto> Handle(ExportReportPdfQuery request, CancellationToken cancellationToken)
    {
        var report = await sender.Send(
            new GetAttendanceReportQuery(request.FromDate, request.ToDate, request.EmployeeId, request.Department),
            cancellationToken);

        var bytes = exportService.GeneratePdf(report);
        var fileName = $"Attendance_{request.FromDate:yyyyMMdd}_{request.ToDate:yyyyMMdd}.pdf";
        return new ReportFileDto(bytes, "application/pdf", fileName);
    }
}
