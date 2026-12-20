using AttendanceManagement.Modules.Attendance.Contracts;

namespace AttendanceManagement.Modules.Reports.Contracts;

public sealed record AttendanceReportDto(
    string Title,
    DateOnly FromDate,
    DateOnly ToDate,
    int TotalRecords,
    int PresentCount,
    int AbsentCount,
    int HalfDayCount,
    int OnLeaveCount,
    int LateCount,
    decimal TotalWorkingHours,
    IReadOnlyList<AttendanceRecordDto> Records);

public sealed record ReportFileDto(
    byte[] Content,
    string ContentType,
    string FileName);
