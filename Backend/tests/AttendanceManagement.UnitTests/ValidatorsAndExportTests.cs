using AttendanceManagement.Modules.Attendance.Application;
using AttendanceManagement.Modules.Attendance.Contracts;
using AttendanceManagement.Modules.Attendance.Domain;
using AttendanceManagement.Modules.Auth.Application;
using AttendanceManagement.Modules.Employees.Application;
using AttendanceManagement.Modules.Leaves.Application;
using AttendanceManagement.Modules.Leaves.Domain;
using AttendanceManagement.Modules.Reports.Contracts;
using AttendanceManagement.Modules.Reports.Infrastructure;

namespace AttendanceManagement.UnitTests;

public class ValidatorsAndExportTests
{
    [Fact]
    public void LoginValidator_RejectsInvalidEmailAndEmptyPassword()
    {
        var result = new LoginCommandValidator().Validate(new LoginCommand("bad-email", ""));
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "Email");
        Assert.Contains(result.Errors, e => e.PropertyName == "Password");
    }

    [Fact]
    public void CreateEmployeeValidator_RejectsShortPasswordAndInvalidRole()
    {
        var cmd = new CreateEmployeeCommand(
            "EMP-1", "A", "B", "a@b.com", "123", "IT", "Dev",
            new DateOnly(2026, 1, 1), null, "short", "SuperUser");

        var result = new CreateEmployeeCommandValidator().Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "InitialPassword");
        Assert.Contains(result.Errors, e => e.PropertyName == "LoginRole");
    }

    [Fact]
    public void ApplyLeaveValidator_RejectsEndDateBeforeStartDate()
    {
        var cmd = new ApplyLeaveCommand(
            Guid.NewGuid(), LeaveType.Casual,
            new DateOnly(2026, 12, 25), new DateOnly(2026, 12, 20), "Trip");

        var result = new ApplyLeaveCommandValidator().Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "EndDate");
    }

    [Fact]
    public void MarkAttendanceValidator_RejectsOnLeaveStatusAndInvalidTimes()
    {
        var cmd = new MarkAttendanceCommand(
            Guid.NewGuid(), new DateOnly(2026, 12, 20), AttendanceStatus.OnLeave,
            new DateTime(2026, 12, 20, 18, 0, 0), new DateTime(2026, 12, 20, 9, 0, 0), null);

        var result = new MarkAttendanceCommandValidator().Validate(cmd);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "Status");
        Assert.Contains(result.Errors, e => e.PropertyName == "CheckOutTime");
    }

    [Fact]
    public void ReportExportService_GeneratesValidExcelAndPdf()
    {
        var report = new AttendanceReportDto(
            "Unit Test Report",
            new DateOnly(2026, 12, 1),
            new DateOnly(2026, 12, 31),
            1, 1, 0, 0, 0, 0, 8m,
            [
                new AttendanceRecordDto(
                    Guid.NewGuid(), Guid.NewGuid(), "EMP-01", "Test User", "IT",
                    new DateOnly(2026, 12, 10),
                    new DateTime(2026, 12, 10, 9, 0, 0),
                    new DateTime(2026, 12, 10, 17, 0, 0),
                    8m, "Present", false, false, "OK")
            ]);

        var service = new ReportExportService();
        var excel = service.GenerateExcel(report);
        var pdf = service.GeneratePdf(report);

        Assert.True(excel.Length > 1000);
        Assert.Equal((byte)'P', excel[0]);
        Assert.Equal((byte)'K', excel[1]);

        Assert.True(pdf.Length > 1000);
        Assert.Equal((byte)'%', pdf[0]);
        Assert.Equal((byte)'P', pdf[1]);
        Assert.Equal((byte)'D', pdf[2]);
        Assert.Equal((byte)'F', pdf[3]);
    }
}
