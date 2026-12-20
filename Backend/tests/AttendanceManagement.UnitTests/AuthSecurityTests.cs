using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using AttendanceManagement.Modules.Auth.Domain;
using AttendanceManagement.Modules.Auth.Infrastructure;
using AttendanceManagement.SharedKernel.Abstractions;
using Microsoft.Extensions.Options;

namespace AttendanceManagement.UnitTests;

public class AuthSecurityTests
{
    private sealed class FixedDateTimeProvider(DateTime utcNow) : IDateTimeProvider
    {
        public DateTime UtcNow => utcNow;
        public DateOnly Today => DateOnly.FromDateTime(utcNow);
    }

    [Fact]
    public void PasswordHashing_HashesAndVerifiesCorrectly()
    {
        var service = new PasswordHashingService();
        var user = new User { Email = "test@ams.local", RoleId = RoleIds.Employee };
        var secret = "UnitTest!StrongPwd#2026";

        var hash = service.HashPassword(user, secret);

        Assert.NotEqual(secret, hash);
        Assert.True(service.VerifyPassword(user, secret, hash));
        Assert.False(service.VerifyPassword(user, "WrongPassword!", hash));
    }

    [Fact]
    public void JwtTokenGenerator_ProducesValidClaimsAndExpiry()
    {
        var now = new DateTime(2026, 12, 20, 10, 0, 0, DateTimeKind.Utc);
        var options = Options.Create(new JwtOptions
        {
            Issuer = "AMS.Test",
            Audience = "AMS.TestClient",
            SecretKey = "UnitTestOnlyKey_Minimum32CharactersLong!!",
            ExpiryMinutes = 60
        });

        var generator = new JwtTokenGenerator(options, new FixedDateTimeProvider(now));
        var user = new User { Email = "admin@ams.local", RoleId = RoleIds.Admin };

        var (tokenString, expiresAt) = generator.GenerateToken(user, RoleNames.Admin);
        var token = new JwtSecurityTokenHandler().ReadJwtToken(tokenString);

        Assert.Equal(now.AddMinutes(60), expiresAt);
        Assert.Equal("AMS.Test", token.Issuer);
        Assert.Contains(token.Claims, c => c.Type == ClaimTypes.Role && c.Value == RoleNames.Admin);
        Assert.Contains(token.Claims, c => c.Type == JwtRegisteredClaimNames.Email && c.Value == "admin@ams.local");
    }
}
