using AttendanceManagement.Modules.Employees.Contracts;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Employees.Infrastructure;

public sealed class EmployeeContractService(EmployeesDbContext dbContext) : IEmployeeContract
{
    public async Task<EmployeeSummaryDto?> GetByIdAsync(Guid employeeId, CancellationToken cancellationToken = default)
    {
        var e = await dbContext.Employees.AsNoTracking().FirstOrDefaultAsync(x => x.Id == employeeId, cancellationToken);
        return e is null ? null : Map(e);
    }

    public async Task<EmployeeSummaryDto?> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var e = await dbContext.Employees.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == userId, cancellationToken);
        return e is null ? null : Map(e);
    }

    public async Task<IReadOnlyList<EmployeeSummaryDto>> GetAllActiveAsync(CancellationToken cancellationToken = default)
    {
        var list = await dbContext.Employees.AsNoTracking()
            .Where(e => e.IsActive)
            .OrderBy(e => e.EmployeeCode)
            .ToListAsync(cancellationToken);

        return list.Select(Map).ToList();
    }

    public async Task<int> GetActiveCountAsync(CancellationToken cancellationToken = default) =>
        await dbContext.Employees.AsNoTracking().CountAsync(e => e.IsActive, cancellationToken);

    private static EmployeeSummaryDto Map(Domain.Employee e) => new(
        e.Id, e.UserId, e.ShiftId, e.EmployeeCode, e.FullName, e.Email, e.Department, e.IsActive);
}
