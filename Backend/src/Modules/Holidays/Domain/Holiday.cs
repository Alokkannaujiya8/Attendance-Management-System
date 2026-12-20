using AttendanceManagement.SharedKernel.Common;

namespace AttendanceManagement.Modules.Holidays.Domain;

public sealed class Holiday : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public DateOnly HolidayDate { get; set; }
    public string Description { get; set; } = string.Empty;
    public bool IsOptional { get; set; }
}
