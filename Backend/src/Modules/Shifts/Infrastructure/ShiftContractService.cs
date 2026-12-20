using AttendanceManagement.Modules.Shifts.Contracts;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Shifts.Infrastructure;

public sealed class ShiftContractService(ShiftsDbContext dbContext) : IShiftContract
{
    public async Task<ShiftDto?> GetShiftByIdAsync(Guid shiftId, CancellationToken cancellationToken = default)
    {
        var s = await dbContext.Shifts.AsNoTracking().FirstOrDefaultAsync(x => x.Id == shiftId, cancellationToken);
        return s is null ? null : new ShiftDto(s.Id, s.Name, s.StartTime, s.EndTime, s.GraceMinutes, s.IsActive, s.CreatedAt);
    }

    public async Task<IReadOnlyList<ShiftDto>> GetActiveShiftsAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.Shifts.AsNoTracking()
            .Where(s => s.IsActive)
            .OrderBy(s => s.StartTime)
            .Select(s => new ShiftDto(s.Id, s.Name, s.StartTime, s.EndTime, s.GraceMinutes, s.IsActive, s.CreatedAt))
            .ToListAsync(cancellationToken);
    }
}
