using AttendanceManagement.Modules.Leaves.Contracts;
using AttendanceManagement.Modules.Leaves.Domain;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Leaves.Infrastructure;

public sealed class LeaveContractService(LeavesDbContext dbContext) : ILeaveContract
{
    public async Task<LeaveStatsDto> GetStatsForDateAsync(DateOnly date, CancellationToken cancellationToken = default)
    {
        var pending = await dbContext.LeaveRequests.AsNoTracking()
            .CountAsync(l => l.Status == LeaveStatus.Pending, cancellationToken);

        var approvedToday = await dbContext.LeaveRequests.AsNoTracking()
            .CountAsync(l => l.Status == LeaveStatus.Approved && l.StartDate <= date && l.EndDate >= date, cancellationToken);

        return new LeaveStatsDto(pending, approvedToday);
    }

    public async Task<int> GetEmployeePendingCountAsync(Guid employeeId, CancellationToken cancellationToken = default) =>
        await dbContext.LeaveRequests.AsNoTracking()
            .CountAsync(l => l.EmployeeId == employeeId && l.Status == LeaveStatus.Pending, cancellationToken);

    public async Task<int> GetEmployeeApprovedCountAsync(Guid employeeId, int year, CancellationToken cancellationToken = default) =>
        await dbContext.LeaveRequests.AsNoTracking()
            .CountAsync(l => l.EmployeeId == employeeId && l.Status == LeaveStatus.Approved && l.StartDate.Year == year, cancellationToken);
}
