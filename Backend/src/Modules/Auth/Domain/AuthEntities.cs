using AttendanceManagement.SharedKernel.Common;

namespace AttendanceManagement.Modules.Auth.Domain;

public static class RoleNames
{
    public const string Admin = "Admin";
    public const string HR = "HR";
    public const string Employee = "Employee";
}

public static class RoleIds
{
    public static readonly Guid Admin = Guid.Parse("11111111-1111-1111-1111-111111111111");
    public static readonly Guid HR = Guid.Parse("22222222-2222-2222-2222-222222222222");
    public static readonly Guid Employee = Guid.Parse("33333333-3333-3333-3333-333333333333");
}

public sealed class Role : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    public ICollection<User> Users { get; set; } = new List<User>();

    public Role() { }

    public Role(Guid id, string name, string description, DateTime createdAt)
    {
        Id = id;
        Name = name;
        Description = description;
        CreatedAt = createdAt;
    }
}

public sealed class User : BaseEntity
{
    public Guid RoleId { get; set; }
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime? LastLoginAt { get; set; }

    public Role Role { get; set; } = null!;
}
