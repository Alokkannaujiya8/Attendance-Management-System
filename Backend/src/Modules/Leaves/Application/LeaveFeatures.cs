using AttendanceManagement.Modules.Attendance.Contracts;
using AttendanceManagement.Modules.Employees.Contracts;
using AttendanceManagement.Modules.Leaves.Contracts;
using AttendanceManagement.Modules.Leaves.Domain;
using AttendanceManagement.Modules.Leaves.Infrastructure;
using AttendanceManagement.SharedKernel.Abstractions;
using AttendanceManagement.SharedKernel.Common;
using AttendanceManagement.SharedKernel.Exceptions;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Leaves.Application;

internal static class LeaveMapper
{
    public static LeaveRequestDto ToDto(LeaveRequest l, EmployeeSummaryDto? emp) => new(
        l.Id,
        l.EmployeeId,
        emp?.EmployeeCode ?? "—",
        emp?.FullName ?? "Unknown",
        emp?.Department ?? "—",
        l.LeaveType.ToString(),
        l.StartDate,
        l.EndDate,
        l.TotalDays,
        l.Reason,
        l.Status.ToString(),
        l.ReviewedByUserId,
        l.ReviewedAt,
        l.ReviewRemarks,
        l.CreatedAt);
}

public sealed record ApplyLeaveCommand(
    Guid EmployeeId,
    LeaveType LeaveType,
    DateOnly StartDate,
    DateOnly EndDate,
    string Reason) : IRequest<LeaveRequestDto>;

public sealed class ApplyLeaveCommandValidator : AbstractValidator<ApplyLeaveCommand>
{
    public ApplyLeaveCommandValidator()
    {
        RuleFor(x => x.EmployeeId).NotEmpty();
        RuleFor(x => x.LeaveType).IsInEnum();
        RuleFor(x => x.EndDate)
            .GreaterThanOrEqualTo(x => x.StartDate)
            .WithMessage("End date must be on or after start date.");
        RuleFor(x => x.Reason)
            .NotEmpty().WithMessage("Reason is required.")
            .MaximumLength(1000);
    }
}

public sealed class ApplyLeaveCommandHandler(
    LeavesDbContext dbContext,
    IEmployeeContract employeeContract,
    IAttendanceContract attendanceContract) : IRequestHandler<ApplyLeaveCommand, LeaveRequestDto>
{
    public async Task<LeaveRequestDto> Handle(ApplyLeaveCommand request, CancellationToken cancellationToken)
    {
        var employee = await employeeContract.GetByIdAsync(request.EmployeeId, cancellationToken)
            ?? throw new NotFoundException("Employee", request.EmployeeId);

        if (!employee.IsActive)
            throw new DomainException("Inactive employees cannot apply for leave.");

        var hasOverlap = await dbContext.LeaveRequests.AnyAsync(l =>
            l.EmployeeId == request.EmployeeId &&
            (l.Status == LeaveStatus.Pending || l.Status == LeaveStatus.Approved) &&
            l.StartDate <= request.EndDate &&
            l.EndDate >= request.StartDate,
            cancellationToken);

        if (hasOverlap)
            throw new ConflictException("You already have a pending or approved leave overlapping these dates.");

        if (await attendanceContract.HasAttendanceConflictForLeaveAsync(
                request.EmployeeId, request.StartDate, request.EndDate, cancellationToken))
        {
            throw new ConflictException("Attendance has already been marked Present/Half-Day for one or more dates in this range.");
        }

        var totalDays = (decimal)(request.EndDate.DayNumber - request.StartDate.DayNumber + 1);

        var entity = new LeaveRequest
        {
            EmployeeId = request.EmployeeId,
            LeaveType = request.LeaveType,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            TotalDays = totalDays,
            Reason = request.Reason.Trim(),
            Status = LeaveStatus.Pending
        };

        dbContext.LeaveRequests.Add(entity);
        await dbContext.SaveChangesAsync(cancellationToken);

        return LeaveMapper.ToDto(entity, employee);
    }
}

public sealed record ReviewLeaveCommand(
    Guid LeaveRequestId,
    bool Approve,
    Guid ReviewerUserId,
    string? Remarks) : IRequest<LeaveRequestDto>;

public sealed class ReviewLeaveCommandValidator : AbstractValidator<ReviewLeaveCommand>
{
    public ReviewLeaveCommandValidator()
    {
        RuleFor(x => x.LeaveRequestId).NotEmpty();
        RuleFor(x => x.ReviewerUserId).NotEmpty();
        RuleFor(x => x.Remarks).MaximumLength(500);
    }
}

public sealed class ReviewLeaveCommandHandler(
    LeavesDbContext dbContext,
    IEmployeeContract employeeContract,
    IAttendanceContract attendanceContract,
    IDateTimeProvider dateTimeProvider) : IRequestHandler<ReviewLeaveCommand, LeaveRequestDto>
{
    public async Task<LeaveRequestDto> Handle(ReviewLeaveCommand request, CancellationToken cancellationToken)
    {
        var entity = await dbContext.LeaveRequests.FirstOrDefaultAsync(l => l.Id == request.LeaveRequestId, cancellationToken)
            ?? throw new NotFoundException("LeaveRequest", request.LeaveRequestId);

        if (entity.Status != LeaveStatus.Pending)
            throw new ConflictException($"This leave request has already been {entity.Status}.");

        if (request.Approve)
        {
            if (await attendanceContract.HasAttendanceConflictForLeaveAsync(
                    entity.EmployeeId, entity.StartDate, entity.EndDate, cancellationToken))
            {
                throw new ConflictException("Cannot approve leave because Present/Half-Day attendance exists in this date range.");
            }

            entity.Status = LeaveStatus.Approved;
            entity.ReviewedByUserId = request.ReviewerUserId;
            entity.ReviewedAt = dateTimeProvider.UtcNow;
            entity.ReviewRemarks = request.Remarks?.Trim();

            await dbContext.SaveChangesAsync(cancellationToken);

            // Sync approved leave to Attendance module via contract (prevents check-in conflict)
            await attendanceContract.MarkApprovedLeaveAsync(
                entity.EmployeeId, entity.StartDate, entity.EndDate, entity.LeaveType.ToString(), cancellationToken);
        }
        else
        {
            entity.Status = LeaveStatus.Rejected;
            entity.ReviewedByUserId = request.ReviewerUserId;
            entity.ReviewedAt = dateTimeProvider.UtcNow;
            entity.ReviewRemarks = request.Remarks?.Trim();
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        var employee = await employeeContract.GetByIdAsync(entity.EmployeeId, cancellationToken);
        return LeaveMapper.ToDto(entity, employee);
    }
}

public sealed record GetLeaveRequestsQuery(
    Guid? EmployeeId = null,
    LeaveStatus? Status = null,
    int Page = 1,
    int PageSize = 15) : IRequest<PagedResult<LeaveRequestDto>>;

public sealed class GetLeaveRequestsQueryHandler(
    LeavesDbContext dbContext,
    IEmployeeContract employeeContract) : IRequestHandler<GetLeaveRequestsQuery, PagedResult<LeaveRequestDto>>
{
    public async Task<PagedResult<LeaveRequestDto>> Handle(GetLeaveRequestsQuery request, CancellationToken cancellationToken)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var query = dbContext.LeaveRequests.AsNoTracking();

        if (request.EmployeeId.HasValue)
            query = query.Where(l => l.EmployeeId == request.EmployeeId.Value);
        if (request.Status.HasValue)
            query = query.Where(l => l.Status == request.Status.Value);

        var totalCount = await query.CountAsync(cancellationToken);

        var rows = await query
            .OrderByDescending(l => l.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var employees = (await employeeContract.GetAllActiveAsync(cancellationToken)).ToDictionary(e => e.Id);
        var items = new List<LeaveRequestDto>(rows.Count);
        foreach (var l in rows)
        {
            if (!employees.TryGetValue(l.EmployeeId, out var emp))
                emp = await employeeContract.GetByIdAsync(l.EmployeeId, cancellationToken);
            items.Add(LeaveMapper.ToDto(l, emp));
        }

        return new PagedResult<LeaveRequestDto>(items, totalCount, page, pageSize);
    }
}
