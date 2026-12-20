using AttendanceManagement.Modules.Attendance.Application;
using AttendanceManagement.Modules.Attendance.Contracts;
using AttendanceManagement.Modules.Attendance.Domain;
using AttendanceManagement.Modules.Employees.Contracts;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Attendance.Infrastructure;

public sealed class AttendanceContractService(
    AttendanceDbContext dbContext,
    IEmployeeContract employeeContract) : IAttendanceContract
{
    public async Task<bool> HasAttendanceConflictForLeaveAsync(
        Guid employeeId,
        DateOnly startDate,
        DateOnly endDate,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.AttendanceRecords.AsNoTracking()
            .AnyAsync(a =>
                a.EmployeeId == employeeId &&
                a.AttendanceDate >= startDate &&
                a.AttendanceDate <= endDate &&
                (a.Status == AttendanceStatus.Present || a.Status == AttendanceStatus.HalfDay),
                cancellationToken);
    }

    public async Task MarkApprovedLeaveAsync(
        Guid employeeId,
        DateOnly startDate,
        DateOnly endDate,
        string leaveType,
        CancellationToken cancellationToken = default)
    {
        var existingDates = (await dbContext.AttendanceRecords
            .Where(a => a.EmployeeId == employeeId && a.AttendanceDate >= startDate && a.AttendanceDate <= endDate)
            .Select(a => a.AttendanceDate)
            .ToListAsync(cancellationToken))
            .ToHashSet();

        for (var d = startDate; d <= endDate; d = d.AddDays(1))
        {
            if (existingDates.Contains(d))
                continue;

            dbContext.AttendanceRecords.Add(new AttendanceRecord
            {
                EmployeeId = employeeId,
                AttendanceDate = d,
                Status = AttendanceStatus.OnLeave,
                WorkingHours = 0m,
                Remarks = $"Approved Leave ({leaveType})"
            });
        }

        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<TodayAttendanceStatsDto> GetTodayStatsAsync(DateOnly date, CancellationToken cancellationToken = default)
    {
        var rows = await dbContext.AttendanceRecords.AsNoTracking()
            .Where(a => a.AttendanceDate == date)
            .ToListAsync(cancellationToken);

        return new TodayAttendanceStatsDto(
            date,
            rows.Count(r => r.Status == AttendanceStatus.Present),
            rows.Count(r => r.Status == AttendanceStatus.Absent),
            rows.Count(r => r.Status == AttendanceStatus.HalfDay),
            rows.Count(r => r.Status == AttendanceStatus.OnLeave),
            rows.Count(r => r.IsLate));
    }

    public async Task<IReadOnlyList<AttendanceRecordDto>> GetRecordsInRangeAsync(
        DateOnly fromDate,
        DateOnly toDate,
        Guid? employeeId = null,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.AttendanceRecords.AsNoTracking()
            .Where(a => a.AttendanceDate >= fromDate && a.AttendanceDate <= toDate);

        if (employeeId.HasValue)
            query = query.Where(a => a.EmployeeId == employeeId.Value);

        var rows = await query
            .OrderBy(a => a.AttendanceDate)
            .ToListAsync(cancellationToken);

        var employees = (await employeeContract.GetAllActiveAsync(cancellationToken))
            .ToDictionary(e => e.Id);

        var result = new List<AttendanceRecordDto>(rows.Count);
        foreach (var r in rows)
        {
            if (!employees.TryGetValue(r.EmployeeId, out var emp))
                emp = await employeeContract.GetByIdAsync(r.EmployeeId, cancellationToken);
            result.Add(AttendanceMapper.ToDto(r, emp));
        }
        return result;
    }
}
