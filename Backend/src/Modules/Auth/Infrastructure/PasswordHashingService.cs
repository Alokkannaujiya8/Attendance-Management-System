using AttendanceManagement.Modules.Auth.Domain;
using Microsoft.AspNetCore.Identity;

namespace AttendanceManagement.Modules.Auth.Infrastructure;

public interface IPasswordHashingService
{
    string HashPassword(User user, string plainPassword);
    bool VerifyPassword(User user, string plainPassword, string passwordHash);
}

public sealed class PasswordHashingService : IPasswordHashingService
{
    private readonly PasswordHasher<User> _hasher = new();

    public string HashPassword(User user, string plainPassword) =>
        _hasher.HashPassword(user, plainPassword);

    public bool VerifyPassword(User user, string plainPassword, string passwordHash)
    {
        var result = _hasher.VerifyHashedPassword(user, passwordHash, plainPassword);
        return result is PasswordVerificationResult.Success or PasswordVerificationResult.SuccessRehashNeeded;
    }
}
