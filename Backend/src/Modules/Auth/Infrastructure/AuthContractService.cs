using AttendanceManagement.Modules.Auth.Contracts;
using AttendanceManagement.Modules.Auth.Domain;
using AttendanceManagement.SharedKernel.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace AttendanceManagement.Modules.Auth.Infrastructure;

public sealed class AuthContractService(
    AuthDbContext dbContext,
    IPasswordHashingService passwordHasher) : IAuthContract
{
    public async Task<AuthUserDto?> GetUserByIdAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var user = await dbContext.Users
            .AsNoTracking()
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);

        return user is null ? null : new AuthUserDto(user.Id, user.Email, user.Role.Name, user.IsActive, user.LastLoginAt);
    }

    public async Task<AuthUserDto?> GetUserByEmailAsync(string email, CancellationToken cancellationToken = default)
    {
        var normalized = email.Trim().ToLowerInvariant();
        var user = await dbContext.Users
            .AsNoTracking()
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Email == normalized, cancellationToken);

        return user is null ? null : new AuthUserDto(user.Id, user.Email, user.Role.Name, user.IsActive, user.LastLoginAt);
    }

    public async Task<Guid> CreateUserAsync(CreateAuthUserRequest request, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var exists = await dbContext.Users.AnyAsync(u => u.Email == normalizedEmail, cancellationToken);
        if (exists)
            throw new ConflictException($"A user account with email '{normalizedEmail}' already exists.");

        var role = await dbContext.Roles.FirstOrDefaultAsync(r => r.Name == request.RoleName, cancellationToken)
            ?? throw new NotFoundException("Role", request.RoleName);

        var user = new User
        {
            RoleId = role.Id,
            Email = normalizedEmail,
            IsActive = true
        };
        user.PasswordHash = passwordHasher.HashPassword(user, request.Password);

        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(cancellationToken);

        return user.Id;
    }

    public async Task SetUserActiveStatusAsync(Guid userId, bool isActive, CancellationToken cancellationToken = default)
    {
        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken)
            ?? throw new NotFoundException("User", userId);

        user.IsActive = isActive;
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task ResetPasswordAsync(Guid userId, string newPassword, CancellationToken cancellationToken = default)
    {
        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken)
            ?? throw new NotFoundException("User", userId);

        user.PasswordHash = passwordHasher.HashPassword(user, newPassword);
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
