namespace AttendanceManagement.Modules.Attendance.Domain;

public static class AttendanceCalculator
{
    public const decimal HalfDayThresholdHours = 4.5m;

    public static bool IsLateArrival(DateTime checkInLocal, TimeOnly shiftStart, int graceMinutes)
    {
        var allowedTime = shiftStart.AddMinutes(graceMinutes);
        return TimeOnly.FromDateTime(checkInLocal) > allowedTime;
    }

    public static bool IsEarlyDeparture(DateTime checkOutLocal, TimeOnly shiftEnd) =>
        TimeOnly.FromDateTime(checkOutLocal) < shiftEnd;

    public static decimal CalculateWorkingHours(DateTime checkIn, DateTime checkOut)
    {
        if (checkOut <= checkIn)
            return 0m;

        return Math.Round((decimal)(checkOut - checkIn).TotalHours, 2, MidpointRounding.AwayFromZero);
    }

    public static AttendanceStatus ResolveStatusAfterCheckOut(decimal workingHours) =>
        workingHours < HalfDayThresholdHours ? AttendanceStatus.HalfDay : AttendanceStatus.Present;
}
