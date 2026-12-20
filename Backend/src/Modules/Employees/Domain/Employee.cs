using AttendanceManagement.SharedKernel.Common;

namespace AttendanceManagement.Modules.Employees.Domain;

public sealed class Employee : BaseEntity
{
    public Guid? UserId { get; set; }
    public Guid? ShiftId { get; set; }
    public string EmployeeCode { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string Designation { get; set; } = string.Empty;
    public DateOnly DateOfJoining { get; set; }
    public bool IsActive { get; set; } = true;

    public string FullName => $"{FirstName} {LastName}".Trim();
}
