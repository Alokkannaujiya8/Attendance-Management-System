using AttendanceManagement.SharedKernel.Common;

namespace AttendanceManagement.Modules.Attendance.Domain;

public enum AttendanceStatus
{
    Present = 1,
    Absent = 2,
    HalfDay = 3,
    OnLeave = 4
}

public sealed class AttendanceRecord : BaseEntity
{
    public Guid EmployeeId { get; set; }
    public DateOnly AttendanceDate { get; set; }
    public DateTime? CheckInTime { get; set; }
    public DateTime? CheckOutTime { get; set; }
    public decimal WorkingHours { get; set; }
    public AttendanceStatus Status { get; set; } = AttendanceStatus.Present;
    public bool IsLate { get; set; }
    public bool IsEarlyDeparture { get; set; }
    public string? Remarks { get; set; }
}
