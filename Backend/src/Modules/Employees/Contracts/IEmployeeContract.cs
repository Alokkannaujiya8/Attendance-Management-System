namespace AttendanceManagement.Modules.Employees.Contracts;

public sealed record EmployeeDto(
    Guid Id,
    Guid? UserId,
    Guid? ShiftId,
    string? ShiftName,
    string EmployeeCode,
    string FirstName,
    string LastName,
    string FullName,
    string Email,
    string Phone,
    string Department,
    string Designation,
    DateOnly DateOfJoining,
    bool IsActive,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public sealed record EmployeeSummaryDto(
    Guid Id,
    Guid? UserId,
    Guid? ShiftId,
    string EmployeeCode,
    string FullName,
    string Email,
    string Department,
    bool IsActive);

public interface IEmployeeContract
{
    Task<EmployeeSummaryDto?> GetByIdAsync(Guid employeeId, CancellationToken cancellationToken = default);
    Task<EmployeeSummaryDto?> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<EmployeeSummaryDto>> GetAllActiveAsync(CancellationToken cancellationToken = default);
    Task<int> GetActiveCountAsync(CancellationToken cancellationToken = default);
}
