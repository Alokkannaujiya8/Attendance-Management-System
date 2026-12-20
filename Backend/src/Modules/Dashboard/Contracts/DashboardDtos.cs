using AttendanceManagement.Modules.Holidays.Contracts;

namespace AttendanceManagement.Modules.Dashboard.Contracts;

public sealed record AdminDashboardDto(
    DateOnly Date,
    int TotalEmployees,
    int PresentToday,
    int AbsentToday,
    int HalfDayToday,
    int OnLeaveToday,
    int LateToday,
    int PendingLeaveRequests,
    decimal AttendancePercentage,
    IReadOnlyList<HolidayDto> UpcomingHolidays);

public sealed record EmployeeDashboardDto(
    DateOnly Date,
    string EmployeeName,
    string EmployeeCode,
    string Department,
    string TodayStatus,
    DateTime? TodayCheckIn,
    DateTime? TodayCheckOut,
    decimal TodayWorkingHours,
    int MonthPresentDays,
    int MonthHalfDays,
    int MonthAbsentDays,
    int MonthLateDays,
    decimal MonthTotalHours,
    int PendingLeaveRequests,
    int ApprovedLeavesThisYear,
    IReadOnlyList<HolidayDto> UpcomingHolidays);
