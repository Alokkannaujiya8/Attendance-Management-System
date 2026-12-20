using AttendanceManagement.Modules.Auth.Contracts;
using AttendanceManagement.Modules.Auth.Infrastructure;
using AttendanceManagement.SharedKernel.Exceptions;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Auth.Application;

public sealed record GetCurrentUserQuery(Guid UserId) : IRequest<AuthUserDto>;

public sealed class GetCurrentUserQueryHandler(AuthDbContext dbContext)
    : IRequestHandler<GetCurrentUserQuery, AuthUserDto>
{
    public async Task<AuthUserDto> Handle(GetCurrentUserQuery request, CancellationToken cancellationToken)
    {
        var user = await dbContext.Users
            .AsNoTracking()
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Id == request.UserId, cancellationToken)
            ?? throw new NotFoundException("User", request.UserId);

        return new AuthUserDto(user.Id, user.Email, user.Role.Name, user.IsActive, user.LastLoginAt);
    }
}
