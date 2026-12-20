using AttendanceManagement.Modules.Attendance.Domain;

namespace AttendanceManagement.UnitTests;

public class AttendanceCalculatorTests
{
    [Fact]
    public void IsLateArrival_WithinGrace_ReturnsFalse()
    {
        var checkIn = new DateTime(2026, 12, 20, 9, 15, 0);
        Assert.False(AttendanceCalculator.IsLateArrival(checkIn, new TimeOnly(9, 0), 15));
    }

    [Fact]
    public void IsLateArrival_AfterGrace_ReturnsTrue()
    {
        var checkIn = new DateTime(2026, 12, 20, 9, 16, 0);
        Assert.True(AttendanceCalculator.IsLateArrival(checkIn, new TimeOnly(9, 0), 15));
    }

    [Fact]
    public void IsEarlyDeparture_BeforeShiftEnd_ReturnsTrue()
    {
        var checkOut = new DateTime(2026, 12, 20, 17, 30, 0);
        Assert.True(AttendanceCalculator.IsEarlyDeparture(checkOut, new TimeOnly(18, 0)));
    }

    [Fact]
    public void IsEarlyDeparture_AtOrAfterShiftEnd_ReturnsFalse()
    {
        var checkOut = new DateTime(2026, 12, 20, 18, 0, 0);
        Assert.False(AttendanceCalculator.IsEarlyDeparture(checkOut, new TimeOnly(18, 0)));
    }

    [Fact]
    public void CalculateWorkingHours_ReturnsRoundedHours()
    {
        var start = new DateTime(2026, 12, 20, 9, 0, 0);
        var end = new DateTime(2026, 12, 20, 17, 30, 0);
        Assert.Equal(8.50m, AttendanceCalculator.CalculateWorkingHours(start, end));
    }

    [Fact]
    public void CalculateWorkingHours_CheckOutBeforeCheckIn_ReturnsZero()
    {
        var start = new DateTime(2026, 12, 20, 17, 0, 0);
        var end = new DateTime(2026, 12, 20, 9, 0, 0);
        Assert.Equal(0m, AttendanceCalculator.CalculateWorkingHours(start, end));
    }

    [Theory]
    [InlineData(2.0, AttendanceStatus.HalfDay)]
    [InlineData(4.49, AttendanceStatus.HalfDay)]
    [InlineData(4.5, AttendanceStatus.Present)]
    [InlineData(8.0, AttendanceStatus.Present)]
    public void ResolveStatusAfterCheckOut_ClassifiesCorrectly(decimal hours, AttendanceStatus expected)
    {
        Assert.Equal(expected, AttendanceCalculator.ResolveStatusAfterCheckOut(hours));
    }
}
