using AttendanceManagement.SharedKernel.Common;

namespace AttendanceManagement.Modules.Shifts.Domain;

public static class DefaultShiftIds
{
    public static readonly Guid General = Guid.Parse("44444444-4444-4444-4444-444444444444");
}

public sealed class Shift : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public int GraceMinutes { get; set; } = 15;
    public bool IsActive { get; set; } = true;

    public Shift() { }

    public Shift(Guid id, string name, TimeOnly startTime, TimeOnly endTime, int graceMinutes, DateTime createdAt)
    {
        Id = id;
        Name = name;
        StartTime = startTime;
        EndTime = endTime;
        GraceMinutes = graceMinutes;
        IsActive = true;
        CreatedAt = createdAt;
    }
}
