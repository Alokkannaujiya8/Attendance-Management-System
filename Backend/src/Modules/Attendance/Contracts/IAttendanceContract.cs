namespace AttendanceManagement.Modules.Attendance.Contracts;

public sealed record AttendanceRecordDto(
    Guid Id,
    Guid EmployeeId,
    string EmployeeCode,
    string EmployeeName,
    string Department,
    DateOnly AttendanceDate,
    DateTime? CheckInTime,
    DateTime? CheckOutTime,
    decimal WorkingHours,
    string Status,
    bool IsLate,
    bool IsEarlyDeparture,
    string? Remarks);

public sealed record MonthlyAttendanceSummaryDto(
    Guid EmployeeId,
    string EmployeeName,
    int Year,
    int Month,
    int PresentDays,
    int AbsentDays,
    int HalfDays,
    int OnLeaveDays,
    int LateDays,
    decimal TotalWorkingHours,
    IReadOnlyList<AttendanceRecordDto> Records);

public sealed record TodayAttendanceStatsDto(
    DateOnly Date,
    int PresentCount,
    int AbsentCount,
    int HalfDayCount,
    int OnLeaveCount,
    int LateCount);

public interface IAttendanceContract
{
    Task<bool> HasAttendanceConflictForLeaveAsync(Guid employeeId, DateOnly startDate, DateOnly endDate, CancellationToken cancellationToken = default);
    Task MarkApprovedLeaveAsync(Guid employeeId, DateOnly startDate, DateOnly endDate, string leaveType, CancellationToken cancellationToken = default);
    Task<TodayAttendanceStatsDto> GetTodayStatsAsync(DateOnly date, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<AttendanceRecordDto>> GetRecordsInRangeAsync(DateOnly fromDate, DateOnly toDate, Guid? employeeId = null, CancellationToken cancellationToken = default);
}
