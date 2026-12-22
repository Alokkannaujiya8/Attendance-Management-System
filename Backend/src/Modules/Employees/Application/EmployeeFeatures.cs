using AttendanceManagement.Modules.Auth.Contracts;
using AttendanceManagement.Modules.Employees.Contracts;
using AttendanceManagement.Modules.Employees.Domain;
using AttendanceManagement.Modules.Employees.Infrastructure;
using AttendanceManagement.Modules.Shifts.Contracts;
using AttendanceManagement.SharedKernel.Common;
using AttendanceManagement.SharedKernel.Exceptions;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Employees.Application;

public sealed record GetEmployeesQuery(
    string? Search = null,
    string? Department = null,
    bool? IsActive = null,
    int Page = 1,
    int PageSize = 10) : IRequest<PagedResult<EmployeeDto>>;

public sealed class GetEmployeesQueryHandler(
    EmployeesDbContext dbContext,
    IShiftContract shiftContract) : IRequestHandler<GetEmployeesQuery, PagedResult<EmployeeDto>>
{
    public async Task<PagedResult<EmployeeDto>> Handle(GetEmployeesQuery request, CancellationToken cancellationToken)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var query = dbContext.Employees.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLower();
            query = query.Where(e =>
                e.FirstName.ToLower().Contains(term) ||
                e.LastName.ToLower().Contains(term) ||
                e.EmployeeCode.ToLower().Contains(term) ||
                e.Email.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(request.Department))
        {
            var dept = request.Department.Trim();
            query = query.Where(e => e.Department == dept);
        }

        if (request.IsActive.HasValue)
            query = query.Where(e => e.IsActive == request.IsActive.Value);

        var totalCount = await query.CountAsync(cancellationToken);

        var shifts = (await shiftContract.GetActiveShiftsAsync(cancellationToken))
            .ToDictionary(s => s.Id, s => s.Name);

        var items = await query
            .OrderBy(e => e.EmployeeCode)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var dtos = items.Select(e => MapToDto(e, e.ShiftId.HasValue ? shifts.GetValueOrDefault(e.ShiftId.Value) : null)).ToList();
        return new PagedResult<EmployeeDto>(dtos, totalCount, page, pageSize);
    }

    internal static EmployeeDto MapToDto(Employee e, string? shiftName) => new(
        e.Id, e.UserId, e.ShiftId, shiftName, e.EmployeeCode,
        e.FirstName, e.LastName, e.FullName, e.Email, e.Phone,
        e.Department, e.Designation, e.DateOfJoining, e.IsActive,
        e.CreatedAt, e.UpdatedAt);
}

public sealed record GetEmployeeByIdQuery(Guid Id) : IRequest<EmployeeDto>;

public sealed class GetEmployeeByIdQueryHandler(
    EmployeesDbContext dbContext,
    IShiftContract shiftContract) : IRequestHandler<GetEmployeeByIdQuery, EmployeeDto>
{
    public async Task<EmployeeDto> Handle(GetEmployeeByIdQuery request, CancellationToken cancellationToken)
    {
        var employee = await dbContext.Employees.AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException("Employee", request.Id);

        string? shiftName = null;
        if (employee.ShiftId.HasValue)
            shiftName = (await shiftContract.GetShiftByIdAsync(employee.ShiftId.Value, cancellationToken))?.Name;

        return GetEmployeesQueryHandler.MapToDto(employee, shiftName);
    }
}

public sealed record GetDepartmentsQuery : IRequest<IReadOnlyList<string>>;

public sealed class GetDepartmentsQueryHandler(EmployeesDbContext dbContext)
    : IRequestHandler<GetDepartmentsQuery, IReadOnlyList<string>>
{
    public async Task<IReadOnlyList<string>> Handle(GetDepartmentsQuery request, CancellationToken cancellationToken) =>
        await dbContext.Employees.AsNoTracking()
            .Select(e => e.Department)
            .Distinct()
            .OrderBy(d => d)
            .ToListAsync(cancellationToken);
}

public sealed record CreateEmployeeCommand(
    string EmployeeCode,
    string FirstName,
    string LastName,
    string Email,
    string Phone,
    string Department,
    string Designation,
    DateOnly DateOfJoining,
    Guid? ShiftId,
    string? InitialPassword,
    string? LoginRole) : IRequest<EmployeeDto>;

public sealed class CreateEmployeeCommandValidator : AbstractValidator<CreateEmployeeCommand>
{
    public CreateEmployeeCommandValidator()
    {
        RuleFor(x => x.EmployeeCode).NotEmpty().MaximumLength(30);
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Phone).MaximumLength(20);
        RuleFor(x => x.Department).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Designation).NotEmpty().MaximumLength(100);
        RuleFor(x => x.InitialPassword)
            .MinimumLength(8).WithMessage("Initial password must be at least 8 characters.")
            .When(x => !string.IsNullOrWhiteSpace(x.InitialPassword));
        RuleFor(x => x.LoginRole)
            .Must(r => r is null or "Admin" or "HR" or "Employee")
            .WithMessage("Role must be Admin, HR, or Employee.");
    }
}

public sealed class CreateEmployeeCommandHandler(
    EmployeesDbContext dbContext,
    IShiftContract shiftContract,
    IAuthContract authContract) : IRequestHandler<CreateEmployeeCommand, EmployeeDto>
{
    public async Task<EmployeeDto> Handle(CreateEmployeeCommand request, CancellationToken cancellationToken)
    {
        var code = request.EmployeeCode.Trim().ToUpperInvariant();
        var email = request.Email.Trim().ToLowerInvariant();

        if (await dbContext.Employees.AnyAsync(e => e.EmployeeCode == code, cancellationToken))
            throw new ConflictException($"Employee code '{code}' already exists.");

        if (await dbContext.Employees.AnyAsync(e => e.Email == email, cancellationToken))
            throw new ConflictException($"An employee with email '{email}' already exists.");

        string? shiftName = null;
        if (request.ShiftId.HasValue)
        {
            var shift = await shiftContract.GetShiftByIdAsync(request.ShiftId.Value, cancellationToken)
                ?? throw new NotFoundException("Shift", request.ShiftId.Value);
            shiftName = shift.Name;
        }

        Guid? userId = null;
        if (!string.IsNullOrWhiteSpace(request.InitialPassword))
        {
            var role = string.IsNullOrWhiteSpace(request.LoginRole) ? "Employee" : request.LoginRole;
            userId = await authContract.CreateUserAsync(
                new CreateAuthUserRequest(email, request.InitialPassword, role),
                cancellationToken);
        }

        var employee = new Employee
        {
            UserId = userId,
            ShiftId = request.ShiftId,
            EmployeeCode = code,
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            Email = email,
            Phone = request.Phone.Trim(),
            Department = request.Department.Trim(),
            Designation = request.Designation.Trim(),
            DateOfJoining = request.DateOfJoining,
            IsActive = true
        };

        dbContext.Employees.Add(employee);
        await dbContext.SaveChangesAsync(cancellationToken);

        return GetEmployeesQueryHandler.MapToDto(employee, shiftName);
    }
}

public sealed record UpdateEmployeeCommand(
    Guid Id,
    string FirstName,
    string LastName,
    string Email,
    string Phone,
    string Department,
    string Designation,
    DateOnly DateOfJoining,
    Guid? ShiftId,
    bool IsActive) : IRequest<EmployeeDto>;

public sealed class UpdateEmployeeCommandValidator : AbstractValidator<UpdateEmployeeCommand>
{
    public UpdateEmployeeCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Phone).MaximumLength(20);
        RuleFor(x => x.Department).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Designation).NotEmpty().MaximumLength(100);
    }
}

public sealed class UpdateEmployeeCommandHandler(
    EmployeesDbContext dbContext,
    IShiftContract shiftContract,
    IAuthContract authContract) : IRequestHandler<UpdateEmployeeCommand, EmployeeDto>
{
    public async Task<EmployeeDto> Handle(UpdateEmployeeCommand request, CancellationToken cancellationToken)
    {
        var employee = await dbContext.Employees.FirstOrDefaultAsync(e => e.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException("Employee", request.Id);

        var email = request.Email.Trim().ToLowerInvariant();
        if (await dbContext.Employees.AnyAsync(e => e.Email == email && e.Id != request.Id, cancellationToken))
            throw new ConflictException($"Another employee with email '{email}' already exists.");

        string? shiftName = null;
        if (request.ShiftId.HasValue)
        {
            var shift = await shiftContract.GetShiftByIdAsync(request.ShiftId.Value, cancellationToken)
                ?? throw new NotFoundException("Shift", request.ShiftId.Value);
            shiftName = shift.Name;
        }

        employee.FirstName = request.FirstName.Trim();
        employee.LastName = request.LastName.Trim();
        employee.Email = email;
        employee.Phone = request.Phone.Trim();
        employee.Department = request.Department.Trim();
        employee.Designation = request.Designation.Trim();
        employee.DateOfJoining = request.DateOfJoining;
        employee.ShiftId = request.ShiftId;
        employee.IsActive = request.IsActive;

        await dbContext.SaveChangesAsync(cancellationToken);

        if (employee.UserId.HasValue)
            await authContract.SetUserActiveStatusAsync(employee.UserId.Value, employee.IsActive, cancellationToken);

        return GetEmployeesQueryHandler.MapToDto(employee, shiftName);
    }
}

public sealed record DeleteEmployeeCommand(Guid Id) : IRequest;

public sealed class DeleteEmployeeCommandHandler(
    EmployeesDbContext dbContext,
    IAuthContract authContract) : IRequestHandler<DeleteEmployeeCommand>
{
    public async Task Handle(DeleteEmployeeCommand request, CancellationToken cancellationToken)
    {
        var employee = await dbContext.Employees.FirstOrDefaultAsync(e => e.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException("Employee", request.Id);

        // Soft delete preserves historical attendance & leave records
        employee.IsActive = false;
        await dbContext.SaveChangesAsync(cancellationToken);

        if (employee.UserId.HasValue)
            await authContract.SetUserActiveStatusAsync(employee.UserId.Value, false, cancellationToken);
    }
}

public sealed record ResetEmployeePasswordCommand(Guid EmployeeId, string NewPassword) : IRequest;

public sealed class ResetEmployeePasswordCommandValidator : AbstractValidator<ResetEmployeePasswordCommand>
{
    public ResetEmployeePasswordCommandValidator()
    {
        RuleFor(x => x.EmployeeId).NotEmpty();
        RuleFor(x => x.NewPassword)
            .NotEmpty().WithMessage("New password is required.")
            .MinimumLength(8).WithMessage("Password must be at least 8 characters.");
    }
}

public sealed class ResetEmployeePasswordCommandHandler(
    EmployeesDbContext dbContext,
    IAuthContract authContract) : IRequestHandler<ResetEmployeePasswordCommand>
{
    public async Task Handle(ResetEmployeePasswordCommand request, CancellationToken cancellationToken)
    {
        var employee = await dbContext.Employees.AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == request.EmployeeId, cancellationToken)
            ?? throw new NotFoundException("Employee", request.EmployeeId);

        if (!employee.UserId.HasValue)
            throw new DomainException("This employee does not have a linked login account.");

        await authContract.ResetPasswordAsync(employee.UserId.Value, request.NewPassword, cancellationToken);
    }
}
