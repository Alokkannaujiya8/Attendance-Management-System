namespace AttendanceManagement.Modules.Shifts.Contracts;

public sealed record ShiftDto(
    Guid Id,
    string Name,
    TimeOnly StartTime,
    TimeOnly EndTime,
    int GraceMinutes,
    bool IsActive,
    DateTime CreatedAt);

public interface IShiftContract
{
    Task<ShiftDto?> GetShiftByIdAsync(Guid shiftId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ShiftDto>> GetActiveShiftsAsync(CancellationToken cancellationToken = default);
}
