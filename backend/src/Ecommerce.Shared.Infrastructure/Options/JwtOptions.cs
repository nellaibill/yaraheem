namespace Ecommerce.Shared.Infrastructure.Options;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    public required string Issuer { get; set; }
    public required string Audience { get; set; }
    public required string SigningKey { get; set; }
    public int AccessTokenMinutes { get; set; } = 15;
    public int RefreshTokenDays { get; set; } = 7;

    /// <summary>Customers (OTP sign-in) stay signed in longer; each use renews it, so a regular customer signs in once per phone.</summary>
    public int CustomerRefreshTokenDays { get; set; } = 90;
}
