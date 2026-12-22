namespace AttendanceManagement.Modules.Auth.Contracts;

public sealed record AuthUserDto(
    Guid Id,
    string Email,
    string Role,
    bool IsActive,
    DateTime? LastLoginAt);

public sealed record LoginResponseDto(
    string AccessToken,
    DateTime ExpiresAtUtc,
    AuthUserDto User);

public sealed record CreateAuthUserRequest(
    string Email,
    string Password,
    string RoleName);

public interface IAuthContract
{
    Task<AuthUserDto?> GetUserByIdAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<AuthUserDto?> GetUserByEmailAsync(string email, CancellationToken cancellationToken = default);
    Task<Guid> CreateUserAsync(CreateAuthUserRequest request, CancellationToken cancellationToken = default);
    Task SetUserActiveStatusAsync(Guid userId, bool isActive, CancellationToken cancellationToken = default);
    Task ResetPasswordAsync(Guid userId, string newPassword, CancellationToken cancellationToken = default);
}
