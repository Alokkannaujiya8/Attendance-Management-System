namespace AttendanceManagement.Modules.Leaves.Contracts;

public sealed record LeaveRequestDto(
    Guid Id,
    Guid EmployeeId,
    string EmployeeCode,
    string EmployeeName,
    string Department,
    string LeaveType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal TotalDays,
    string Reason,
    string Status,
    Guid? ReviewedByUserId,
    DateTime? ReviewedAt,
    string? ReviewRemarks,
    DateTime CreatedAt);

public sealed record LeaveStatsDto(
    int PendingCount,
    int ApprovedTodayCount);

public interface ILeaveContract
{
    Task<LeaveStatsDto> GetStatsForDateAsync(DateOnly date, CancellationToken cancellationToken = default);
    Task<int> GetEmployeePendingCountAsync(Guid employeeId, CancellationToken cancellationToken = default);
    Task<int> GetEmployeeApprovedCountAsync(Guid employeeId, int year, CancellationToken cancellationToken = default);
}
