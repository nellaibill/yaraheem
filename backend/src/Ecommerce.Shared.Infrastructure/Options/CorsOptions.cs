namespace Ecommerce.Shared.Infrastructure.Options;

public sealed class CorsOptions
{
    public const string SectionName = "Cors";

    public string[] AllowedOrigins { get; set; } = [];

    /// <summary>
    /// The API serves the web app itself from one address (a copy installed on the restaurant's own PC): no other site
    /// needs to call it, so <see cref="AllowedOrigins"/> is ignored and every cross-origin request is refused.
    /// </summary>
    public bool SameOriginOnly { get; set; }
}
