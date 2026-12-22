using AttendanceManagement.Modules.Auth.Contracts;
using AttendanceManagement.Modules.Auth.Infrastructure;
using AttendanceManagement.SharedKernel.Abstractions;
using AttendanceManagement.SharedKernel.Common;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Auth.Application;

public sealed record LoginCommand(string Email, string Password) : IRequest<Result<LoginResponseDto>>;

public sealed class LoginCommandValidator : AbstractValidator<LoginCommand>
{
    public LoginCommandValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email is required.")
            .EmailAddress().WithMessage("Enter a valid email address.");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Password is required.");
    }
}

public sealed class LoginCommandHandler(
    AuthDbContext dbContext,
    IPasswordHashingService passwordHasher,
    IJwtTokenGenerator jwtTokenGenerator,
    IDateTimeProvider dateTimeProvider) : IRequestHandler<LoginCommand, Result<LoginResponseDto>>
{
    private static readonly Error InvalidCredentialsError =
        new("Auth.InvalidCredentials", "Invalid email or password.");

    public async Task<Result<LoginResponseDto>> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var user = await dbContext.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (user is null || !user.IsActive)
            return Result.Failure<LoginResponseDto>(InvalidCredentialsError);

        if (!passwordHasher.VerifyPassword(user, request.Password, user.PasswordHash))
            return Result.Failure<LoginResponseDto>(InvalidCredentialsError);

        user.LastLoginAt = dateTimeProvider.UtcNow;
        await dbContext.SaveChangesAsync(cancellationToken);

        var (token, expiresAtUtc) = jwtTokenGenerator.GenerateToken(user, user.Role.Name);

        var userDto = new AuthUserDto(
            user.Id,
            user.Email,
            user.Role.Name,
            user.IsActive,
            user.LastLoginAt);

        return Result.Success(new LoginResponseDto(token, expiresAtUtc, userDto));
    }
}
