using AttendanceManagement.Modules.Attendance.Contracts;
using AttendanceManagement.Modules.Dashboard.Contracts;
using AttendanceManagement.Modules.Employees.Contracts;
using AttendanceManagement.Modules.Holidays.Contracts;
using AttendanceManagement.Modules.Leaves.Contracts;
using AttendanceManagement.SharedKernel.Abstractions;
using MediatR;

namespace AttendanceManagement.Modules.Dashboard.Application;

public sealed record GetAdminDashboardQuery : IRequest<AdminDashboardDto>;

public sealed class GetAdminDashboardQueryHandler(
    IEmployeeContract employeeContract,
    IAttendanceContract attendanceContract,
    ILeaveContract leaveContract,
    IHolidayContract holidayContract,
    IDateTimeProvider dateTimeProvider) : IRequestHandler<GetAdminDashboardQuery, AdminDashboardDto>
{
    public async Task<AdminDashboardDto> Handle(GetAdminDashboardQuery request, CancellationToken cancellationToken)
    {
        var today = dateTimeProvider.Today;

        var totalEmployees = await employeeContract.GetActiveCountAsync(cancellationToken);
        var attStats = await attendanceContract.GetTodayStatsAsync(today, cancellationToken);
        var leaveStats = await leaveContract.GetStatsForDateAsync(today, cancellationToken);
        var upcomingHolidays = await holidayContract.GetUpcomingHolidaysAsync(today, 5, cancellationToken);

        var onLeaveToday = Math.Max(attStats.OnLeaveCount, leaveStats.ApprovedTodayCount);
        var presentEffective = attStats.PresentCount + attStats.HalfDayCount;
        var absentToday = Math.Max(attStats.AbsentCount, Math.Max(0, totalEmployees - presentEffective - onLeaveToday));
        var attendancePct = totalEmployees == 0
            ? 0m
            : Math.Round((decimal)presentEffective / totalEmployees * 100m, 1, MidpointRounding.AwayFromZero);

        return new AdminDashboardDto(
            today,
            totalEmployees,
            attStats.PresentCount,
            absentToday,
            attStats.HalfDayCount,
            onLeaveToday,
            attStats.LateCount,
            leaveStats.PendingCount,
            attendancePct,
            upcomingHolidays);
    }
}

public sealed record GetEmployeeDashboardQuery(Guid UserId) : IRequest<EmployeeDashboardDto?>;

public sealed class GetEmployeeDashboardQueryHandler(
    IEmployeeContract employeeContract,
    IAttendanceContract attendanceContract,
    ILeaveContract leaveContract,
    IHolidayContract holidayContract,
    IDateTimeProvider dateTimeProvider) : IRequestHandler<GetEmployeeDashboardQuery, EmployeeDashboardDto?>
{
    public async Task<EmployeeDashboardDto?> Handle(GetEmployeeDashboardQuery request, CancellationToken cancellationToken)
    {
        var employee = await employeeContract.GetByUserIdAsync(request.UserId, cancellationToken);
        if (employee is null)
            return null;

        var today = dateTimeProvider.Today;
        var monthStart = new DateOnly(today.Year, today.Month, 1);

        var monthRecords = await attendanceContract.GetRecordsInRangeAsync(monthStart, today, employee.Id, cancellationToken);
        var todayRec = monthRecords.FirstOrDefault(r => r.AttendanceDate == today);
        var pendingLeaves = await leaveContract.GetEmployeePendingCountAsync(employee.Id, cancellationToken);
        var approvedLeaves = await leaveContract.GetEmployeeApprovedCountAsync(employee.Id, today.Year, cancellationToken);
        var upcomingHolidays = await holidayContract.GetUpcomingHolidaysAsync(today, 5, cancellationToken);

        return new EmployeeDashboardDto(
            today,
            employee.FullName,
            employee.EmployeeCode,
            employee.Department,
            todayRec?.Status ?? "Not Checked In",
            todayRec?.CheckInTime,
            todayRec?.CheckOutTime,
            todayRec?.WorkingHours ?? 0m,
            monthRecords.Count(r => r.Status == "Present"),
            monthRecords.Count(r => r.Status == "HalfDay"),
            monthRecords.Count(r => r.Status == "Absent"),
            monthRecords.Count(r => r.IsLate),
            monthRecords.Sum(r => r.WorkingHours),
            pendingLeaves,
            approvedLeaves,
            upcomingHolidays);
    }
}
