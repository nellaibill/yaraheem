using Ecommerce.Shared.Kernel;

namespace Ecommerce.Modules.Identity.Domain;

public class User : BaseEntity, ISoftDeletable
{
    public required string Email { get; set; }

    /// <summary>
    /// What restaurant staff type to sign in (e.g. "ravi"), stored lower case. Unique among users of the same role,
    /// so the demo can use "demo" for every role. Null for customers and accounts that sign in by email.
    /// </summary>
    public string? Username { get; set; }
    public required string PasswordHash { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public string? PhoneNumber { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<UserRole> UserRoles { get; set; } = [];
    public ICollection<RefreshToken> RefreshTokens { get; set; } = [];
}
