using AttendanceManagement.Modules.Holidays.Contracts;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Holidays.Infrastructure;

public sealed class HolidayContractService(HolidaysDbContext dbContext) : IHolidayContract
{
    public async Task<bool> IsHolidayAsync(DateOnly date, CancellationToken cancellationToken = default) =>
        await dbContext.Holidays.AsNoTracking().AnyAsync(h => h.HolidayDate == date && !h.IsOptional, cancellationToken);

    public async Task<IReadOnlyList<HolidayDto>> GetUpcomingHolidaysAsync(
        DateOnly fromDate,
        int count = 5,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.Holidays.AsNoTracking()
            .Where(h => h.HolidayDate >= fromDate)
            .OrderBy(h => h.HolidayDate)
            .Take(count)
            .Select(h => new HolidayDto(h.Id, h.Name, h.HolidayDate, h.Description, h.IsOptional))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<HolidayDto>> GetHolidaysInRangeAsync(
        DateOnly fromDate,
        DateOnly toDate,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.Holidays.AsNoTracking()
            .Where(h => h.HolidayDate >= fromDate && h.HolidayDate <= toDate)
            .OrderBy(h => h.HolidayDate)
            .Select(h => new HolidayDto(h.Id, h.Name, h.HolidayDate, h.Description, h.IsOptional))
            .ToListAsync(cancellationToken);
    }
}
