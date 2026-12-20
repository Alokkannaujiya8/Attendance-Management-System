using AttendanceManagement.Modules.Holidays.Contracts;
using AttendanceManagement.Modules.Holidays.Domain;
using AttendanceManagement.Modules.Holidays.Infrastructure;
using AttendanceManagement.SharedKernel.Exceptions;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Holidays.Application;

public sealed record GetHolidaysQuery(int? Year = null) : IRequest<IReadOnlyList<HolidayDto>>;

public sealed class GetHolidaysQueryHandler(HolidaysDbContext dbContext)
    : IRequestHandler<GetHolidaysQuery, IReadOnlyList<HolidayDto>>
{
    public async Task<IReadOnlyList<HolidayDto>> Handle(GetHolidaysQuery request, CancellationToken cancellationToken)
    {
        var query = dbContext.Holidays.AsNoTracking();
        if (request.Year.HasValue)
            query = query.Where(h => h.HolidayDate.Year == request.Year.Value);

        return await query
            .OrderBy(h => h.HolidayDate)
            .Select(h => new HolidayDto(h.Id, h.Name, h.HolidayDate, h.Description, h.IsOptional))
            .ToListAsync(cancellationToken);
    }
}

public sealed record CreateHolidayCommand(
    string Name,
    DateOnly HolidayDate,
    string? Description,
    bool IsOptional) : IRequest<HolidayDto>;

public sealed class CreateHolidayCommandValidator : AbstractValidator<CreateHolidayCommand>
{
    public CreateHolidayCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Description).MaximumLength(500);
    }
}

public sealed class CreateHolidayCommandHandler(HolidaysDbContext dbContext)
    : IRequestHandler<CreateHolidayCommand, HolidayDto>
{
    public async Task<HolidayDto> Handle(CreateHolidayCommand request, CancellationToken cancellationToken)
    {
        if (await dbContext.Holidays.AnyAsync(h => h.HolidayDate == request.HolidayDate, cancellationToken))
            throw new ConflictException($"A holiday already exists on {request.HolidayDate:yyyy-MM-dd}.");

        var holiday = new Holiday
        {
            Name = request.Name.Trim(),
            HolidayDate = request.HolidayDate,
            Description = request.Description?.Trim() ?? string.Empty,
            IsOptional = request.IsOptional
        };

        dbContext.Holidays.Add(holiday);
        await dbContext.SaveChangesAsync(cancellationToken);

        return new HolidayDto(holiday.Id, holiday.Name, holiday.HolidayDate, holiday.Description, holiday.IsOptional);
    }
}

public sealed record DeleteHolidayCommand(Guid Id) : IRequest;

public sealed class DeleteHolidayCommandHandler(HolidaysDbContext dbContext)
    : IRequestHandler<DeleteHolidayCommand>
{
    public async Task Handle(DeleteHolidayCommand request, CancellationToken cancellationToken)
    {
        var holiday = await dbContext.Holidays.FirstOrDefaultAsync(h => h.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException("Holiday", request.Id);

        dbContext.Holidays.Remove(holiday);
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
