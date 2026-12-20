using AttendanceManagement.Modules.Attendance.Contracts;
using AttendanceManagement.Modules.Attendance.Domain;
using AttendanceManagement.Modules.Attendance.Infrastructure;
using AttendanceManagement.Modules.Employees.Contracts;
using AttendanceManagement.Modules.Holidays.Contracts;
using AttendanceManagement.Modules.Shifts.Contracts;
using AttendanceManagement.SharedKernel.Abstractions;
using AttendanceManagement.SharedKernel.Common;
using AttendanceManagement.SharedKernel.Exceptions;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Attendance.Application;

internal static class AttendanceMapper
{
    public static AttendanceRecordDto ToDto(AttendanceRecord r, EmployeeSummaryDto? emp) => new(
        r.Id,
        r.EmployeeId,
        emp?.EmployeeCode ?? "—",
        emp?.FullName ?? "Unknown",
        emp?.Department ?? "—",
        r.AttendanceDate,
        r.CheckInTime,
        r.CheckOutTime,
        r.WorkingHours,
        r.Status.ToString(),
        r.IsLate,
        r.IsEarlyDeparture,
        r.Remarks);
}

public sealed record CheckInCommand(Guid EmployeeId, string? Remarks = null) : IRequest<AttendanceRecordDto>;

public sealed class CheckInCommandHandler(
    AttendanceDbContext dbContext,
    IEmployeeContract employeeContract,
    IShiftContract shiftContract,
    IHolidayContract holidayContract,
    IDateTimeProvider dateTimeProvider) : IRequestHandler<CheckInCommand, AttendanceRecordDto>
{
    public async Task<AttendanceRecordDto> Handle(CheckInCommand request, CancellationToken cancellationToken)
    {
        var employee = await employeeContract.GetByIdAsync(request.EmployeeId, cancellationToken)
            ?? throw new NotFoundException("Employee", request.EmployeeId);

        if (!employee.IsActive)
            throw new DomainException("Inactive employees cannot check in.");

        var today = dateTimeProvider.Today;
        var nowLocal = DateTime.Now;

        if (await holidayContract.IsHolidayAsync(today, cancellationToken))
            throw new ConflictException($"Today ({today:yyyy-MM-dd}) is a mandatory holiday.");

        var existing = await dbContext.AttendanceRecords
            .FirstOrDefaultAsync(a => a.EmployeeId == request.EmployeeId && a.AttendanceDate == today, cancellationToken);

        if (existing is not null)
        {
            if (existing.Status == AttendanceStatus.OnLeave)
                throw new ConflictException("Cannot check in on an approved leave day.");
            throw new ConflictException($"Attendance has already been recorded for {today:yyyy-MM-dd}.");
        }

        var isLate = false;
        if (employee.ShiftId.HasValue)
        {
            var shift = await shiftContract.GetShiftByIdAsync(employee.ShiftId.Value, cancellationToken);
            if (shift is not null)
                isLate = AttendanceCalculator.IsLateArrival(nowLocal, shift.StartTime, shift.GraceMinutes);
        }

        var record = new AttendanceRecord
        {
            EmployeeId = employee.Id,
            AttendanceDate = today,
            CheckInTime = nowLocal,
            Status = AttendanceStatus.Present,
            IsLate = isLate,
            Remarks = request.Remarks?.Trim()
        };

        dbContext.AttendanceRecords.Add(record);
        await dbContext.SaveChangesAsync(cancellationToken);

        return AttendanceMapper.ToDto(record, employee);
    }
}

public sealed record CheckOutCommand(Guid EmployeeId, string? Remarks = null) : IRequest<AttendanceRecordDto>;

public sealed class CheckOutCommandHandler(
    AttendanceDbContext dbContext,
    IEmployeeContract employeeContract,
    IShiftContract shiftContract,
    IDateTimeProvider dateTimeProvider) : IRequestHandler<CheckOutCommand, AttendanceRecordDto>
{
    public async Task<AttendanceRecordDto> Handle(CheckOutCommand request, CancellationToken cancellationToken)
    {
        var employee = await employeeContract.GetByIdAsync(request.EmployeeId, cancellationToken)
            ?? throw new NotFoundException("Employee", request.EmployeeId);

        var today = dateTimeProvider.Today;
        var nowLocal = DateTime.Now;

        var record = await dbContext.AttendanceRecords
            .FirstOrDefaultAsync(a => a.EmployeeId == request.EmployeeId && a.AttendanceDate == today, cancellationToken)
            ?? throw new DomainException("You must check in before checking out.");

        if (record.CheckInTime is null)
            throw new DomainException("No check-in time found for today.");

        if (record.CheckOutTime is not null)
            throw new ConflictException("You have already checked out today.");

        var isEarlyDeparture = false;
        if (employee.ShiftId.HasValue)
        {
            var shift = await shiftContract.GetShiftByIdAsync(employee.ShiftId.Value, cancellationToken);
            if (shift is not null)
                isEarlyDeparture = AttendanceCalculator.IsEarlyDeparture(nowLocal, shift.EndTime);
        }

        record.CheckOutTime = nowLocal;
        record.WorkingHours = AttendanceCalculator.CalculateWorkingHours(record.CheckInTime.Value, nowLocal);
        record.IsEarlyDeparture = isEarlyDeparture;
        record.Status = AttendanceCalculator.ResolveStatusAfterCheckOut(record.WorkingHours);

        if (!string.IsNullOrWhiteSpace(request.Remarks))
            record.Remarks = string.IsNullOrWhiteSpace(record.Remarks)
                ? request.Remarks.Trim()
                : $"{record.Remarks} | {request.Remarks.Trim()}";

        await dbContext.SaveChangesAsync(cancellationToken);

        return AttendanceMapper.ToDto(record, employee);
    }
}

public sealed record MarkAttendanceCommand(
    Guid EmployeeId,
    DateOnly AttendanceDate,
    AttendanceStatus Status,
    DateTime? CheckInTime,
    DateTime? CheckOutTime,
    string? Remarks) : IRequest<AttendanceRecordDto>;

public sealed class MarkAttendanceCommandValidator : AbstractValidator<MarkAttendanceCommand>
{
    public MarkAttendanceCommandValidator()
    {
        RuleFor(x => x.EmployeeId).NotEmpty();
        RuleFor(x => x.Status)
            .Must(s => s is AttendanceStatus.Present or AttendanceStatus.Absent or AttendanceStatus.HalfDay)
            .WithMessage("Status must be Present, Absent, or HalfDay.");
        RuleFor(x => x.Remarks).MaximumLength(500);
        RuleFor(x => x.CheckOutTime)
            .GreaterThan(x => x.CheckInTime!.Value)
            .When(x => x.CheckInTime.HasValue && x.CheckOutTime.HasValue)
            .WithMessage("Check-out time must be after check-in time.");
    }
}

public sealed class MarkAttendanceCommandHandler(
    AttendanceDbContext dbContext,
    IEmployeeContract employeeContract,
    IShiftContract shiftContract) : IRequestHandler<MarkAttendanceCommand, AttendanceRecordDto>
{
    public async Task<AttendanceRecordDto> Handle(MarkAttendanceCommand request, CancellationToken cancellationToken)
    {
        var employee = await employeeContract.GetByIdAsync(request.EmployeeId, cancellationToken)
            ?? throw new NotFoundException("Employee", request.EmployeeId);

        var duplicate = await dbContext.AttendanceRecords
            .FirstOrDefaultAsync(a => a.EmployeeId == request.EmployeeId && a.AttendanceDate == request.AttendanceDate, cancellationToken);

        if (duplicate is not null)
            throw new ConflictException(
                duplicate.Status == AttendanceStatus.OnLeave
                    ? $"Employee is on approved leave on {request.AttendanceDate:yyyy-MM-dd}."
                    : $"Attendance already exists for {employee.FullName} on {request.AttendanceDate:yyyy-MM-dd}.");

        decimal workingHours = 0m;
        bool isLate = false;
        bool isEarly = false;

        if (request.CheckInTime.HasValue && request.CheckOutTime.HasValue)
            workingHours = AttendanceCalculator.CalculateWorkingHours(request.CheckInTime.Value, request.CheckOutTime.Value);
        else if (request.Status == AttendanceStatus.Present)
            workingHours = 8m;
        else if (request.Status == AttendanceStatus.HalfDay)
            workingHours = 4m;

        if (employee.ShiftId.HasValue && (request.CheckInTime.HasValue || request.CheckOutTime.HasValue))
        {
            var shift = await shiftContract.GetShiftByIdAsync(employee.ShiftId.Value, cancellationToken);
            if (shift is not null)
            {
                if (request.CheckInTime.HasValue)
                    isLate = AttendanceCalculator.IsLateArrival(request.CheckInTime.Value, shift.StartTime, shift.GraceMinutes);
                if (request.CheckOutTime.HasValue)
                    isEarly = AttendanceCalculator.IsEarlyDeparture(request.CheckOutTime.Value, shift.EndTime);
            }
        }

        var record = new AttendanceRecord
        {
            EmployeeId = employee.Id,
            AttendanceDate = request.AttendanceDate,
            CheckInTime = request.CheckInTime,
            CheckOutTime = request.CheckOutTime,
            WorkingHours = workingHours,
            Status = request.Status,
            IsLate = isLate,
            IsEarlyDeparture = isEarly,
            Remarks = request.Remarks?.Trim()
        };

        dbContext.AttendanceRecords.Add(record);
        await dbContext.SaveChangesAsync(cancellationToken);

        return AttendanceMapper.ToDto(record, employee);
    }
}

public sealed record GetTodayAttendanceQuery(Guid EmployeeId) : IRequest<AttendanceRecordDto?>;

public sealed class GetTodayAttendanceQueryHandler(
    AttendanceDbContext dbContext,
    IEmployeeContract employeeContract,
    IDateTimeProvider dateTimeProvider) : IRequestHandler<GetTodayAttendanceQuery, AttendanceRecordDto?>
{
    public async Task<AttendanceRecordDto?> Handle(GetTodayAttendanceQuery request, CancellationToken cancellationToken)
    {
        var employee = await employeeContract.GetByIdAsync(request.EmployeeId, cancellationToken);
        if (employee is null)
            return null;

        var record = await dbContext.AttendanceRecords.AsNoTracking()
            .FirstOrDefaultAsync(a => a.EmployeeId == request.EmployeeId && a.AttendanceDate == dateTimeProvider.Today, cancellationToken);

        return record is null ? null : AttendanceMapper.ToDto(record, employee);
    }
}

public sealed record GetAttendanceHistoryQuery(
    Guid? EmployeeId = null,
    DateOnly? FromDate = null,
    DateOnly? ToDate = null,
    AttendanceStatus? Status = null,
    int Page = 1,
    int PageSize = 15) : IRequest<PagedResult<AttendanceRecordDto>>;

public sealed class GetAttendanceHistoryQueryHandler(
    AttendanceDbContext dbContext,
    IEmployeeContract employeeContract) : IRequestHandler<GetAttendanceHistoryQuery, PagedResult<AttendanceRecordDto>>
{
    public async Task<PagedResult<AttendanceRecordDto>> Handle(GetAttendanceHistoryQuery request, CancellationToken cancellationToken)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var query = dbContext.AttendanceRecords.AsNoTracking();

        if (request.EmployeeId.HasValue)
            query = query.Where(a => a.EmployeeId == request.EmployeeId.Value);
        if (request.FromDate.HasValue)
            query = query.Where(a => a.AttendanceDate >= request.FromDate.Value);
        if (request.ToDate.HasValue)
            query = query.Where(a => a.AttendanceDate <= request.ToDate.Value);
        if (request.Status.HasValue)
            query = query.Where(a => a.Status == request.Status.Value);

        var totalCount = await query.CountAsync(cancellationToken);

        var rows = await query
            .OrderByDescending(a => a.AttendanceDate)
            .ThenByDescending(a => a.CheckInTime)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var employees = (await employeeContract.GetAllActiveAsync(cancellationToken))
            .ToDictionary(e => e.Id);

        var items = new List<AttendanceRecordDto>(rows.Count);
        foreach (var r in rows)
        {
            if (!employees.TryGetValue(r.EmployeeId, out var emp))
                emp = await employeeContract.GetByIdAsync(r.EmployeeId, cancellationToken);
            items.Add(AttendanceMapper.ToDto(r, emp));
        }

        return new PagedResult<AttendanceRecordDto>(items, totalCount, page, pageSize);
    }
}

public sealed record GetMonthlyAttendanceQuery(Guid EmployeeId, int Year, int Month) : IRequest<MonthlyAttendanceSummaryDto>;

public sealed class GetMonthlyAttendanceQueryHandler(
    AttendanceDbContext dbContext,
    IEmployeeContract employeeContract) : IRequestHandler<GetMonthlyAttendanceQuery, MonthlyAttendanceSummaryDto>
{
    public async Task<MonthlyAttendanceSummaryDto> Handle(GetMonthlyAttendanceQuery request, CancellationToken cancellationToken)
    {
        var employee = await employeeContract.GetByIdAsync(request.EmployeeId, cancellationToken)
            ?? throw new NotFoundException("Employee", request.EmployeeId);

        var start = new DateOnly(request.Year, request.Month, 1);
        var end = start.AddMonths(1).AddDays(-1);

        var rows = await dbContext.AttendanceRecords.AsNoTracking()
            .Where(a => a.EmployeeId == request.EmployeeId && a.AttendanceDate >= start && a.AttendanceDate <= end)
            .OrderBy(a => a.AttendanceDate)
            .ToListAsync(cancellationToken);

        var records = rows.Select(r => AttendanceMapper.ToDto(r, employee)).ToList();

        return new MonthlyAttendanceSummaryDto(
            employee.Id,
            employee.FullName,
            request.Year,
            request.Month,
            rows.Count(r => r.Status == AttendanceStatus.Present),
            rows.Count(r => r.Status == AttendanceStatus.Absent),
            rows.Count(r => r.Status == AttendanceStatus.HalfDay),
            rows.Count(r => r.Status == AttendanceStatus.OnLeave),
            rows.Count(r => r.IsLate),
            rows.Sum(r => r.WorkingHours),
            records);
    }
}
