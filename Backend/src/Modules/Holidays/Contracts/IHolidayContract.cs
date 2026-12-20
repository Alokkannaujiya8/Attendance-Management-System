namespace AttendanceManagement.Modules.Holidays.Contracts;

public sealed record HolidayDto(
    Guid Id,
    string Name,
    DateOnly HolidayDate,
    string Description,
    bool IsOptional);

public interface IHolidayContract
{
    Task<bool> IsHolidayAsync(DateOnly date, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<HolidayDto>> GetUpcomingHolidaysAsync(DateOnly fromDate, int count = 5, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<HolidayDto>> GetHolidaysInRangeAsync(DateOnly fromDate, DateOnly toDate, CancellationToken cancellationToken = default);
}
