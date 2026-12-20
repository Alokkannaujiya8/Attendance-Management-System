using AttendanceManagement.Modules.Shifts.Contracts;
using AttendanceManagement.Modules.Shifts.Domain;
using AttendanceManagement.Modules.Shifts.Infrastructure;
using AttendanceManagement.SharedKernel.Exceptions;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Shifts.Application;

public sealed record GetShiftsQuery(bool ActiveOnly = false) : IRequest<IReadOnlyList<ShiftDto>>;

public sealed class GetShiftsQueryHandler(ShiftsDbContext dbContext)
    : IRequestHandler<GetShiftsQuery, IReadOnlyList<ShiftDto>>
{
    public async Task<IReadOnlyList<ShiftDto>> Handle(GetShiftsQuery request, CancellationToken cancellationToken)
    {
        var query = dbContext.Shifts.AsNoTracking();
        if (request.ActiveOnly)
            query = query.Where(s => s.IsActive);

        return await query
            .OrderBy(s => s.StartTime)
            .Select(s => new ShiftDto(s.Id, s.Name, s.StartTime, s.EndTime, s.GraceMinutes, s.IsActive, s.CreatedAt))
            .ToListAsync(cancellationToken);
    }
}

public sealed record CreateShiftCommand(
    string Name,
    TimeOnly StartTime,
    TimeOnly EndTime,
    int GraceMinutes) : IRequest<ShiftDto>;

public sealed class CreateShiftCommandValidator : AbstractValidator<CreateShiftCommand>
{
    public CreateShiftCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.GraceMinutes).InclusiveBetween(0, 120);
        RuleFor(x => x.EndTime).NotEqual(x => x.StartTime)
            .WithMessage("End time must differ from start time.");
    }
}

public sealed class CreateShiftCommandHandler(ShiftsDbContext dbContext)
    : IRequestHandler<CreateShiftCommand, ShiftDto>
{
    public async Task<ShiftDto> Handle(CreateShiftCommand request, CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (await dbContext.Shifts.AnyAsync(s => s.Name == name, cancellationToken))
            throw new ConflictException($"Shift '{name}' already exists.");

        var shift = new Shift
        {
            Name = name,
            StartTime = request.StartTime,
            EndTime = request.EndTime,
            GraceMinutes = request.GraceMinutes,
            IsActive = true
        };

        dbContext.Shifts.Add(shift);
        await dbContext.SaveChangesAsync(cancellationToken);

        return new ShiftDto(shift.Id, shift.Name, shift.StartTime, shift.EndTime, shift.GraceMinutes, shift.IsActive, shift.CreatedAt);
    }
}

public sealed record UpdateShiftCommand(
    Guid Id,
    string Name,
    TimeOnly StartTime,
    TimeOnly EndTime,
    int GraceMinutes,
    bool IsActive) : IRequest<ShiftDto>;

public sealed class UpdateShiftCommandValidator : AbstractValidator<UpdateShiftCommand>
{
    public UpdateShiftCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.GraceMinutes).InclusiveBetween(0, 120);
        RuleFor(x => x.EndTime).NotEqual(x => x.StartTime);
    }
}

public sealed class UpdateShiftCommandHandler(ShiftsDbContext dbContext)
    : IRequestHandler<UpdateShiftCommand, ShiftDto>
{
    public async Task<ShiftDto> Handle(UpdateShiftCommand request, CancellationToken cancellationToken)
    {
        var shift = await dbContext.Shifts.FirstOrDefaultAsync(s => s.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException("Shift", request.Id);

        var name = request.Name.Trim();
        if (await dbContext.Shifts.AnyAsync(s => s.Name == name && s.Id != request.Id, cancellationToken))
            throw new ConflictException($"Shift '{name}' already exists.");

        shift.Name = name;
        shift.StartTime = request.StartTime;
        shift.EndTime = request.EndTime;
        shift.GraceMinutes = request.GraceMinutes;
        shift.IsActive = request.IsActive;

        await dbContext.SaveChangesAsync(cancellationToken);

        return new ShiftDto(shift.Id, shift.Name, shift.StartTime, shift.EndTime, shift.GraceMinutes, shift.IsActive, shift.CreatedAt);
    }
}
