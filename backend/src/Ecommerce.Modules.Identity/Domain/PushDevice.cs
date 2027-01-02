using Ecommerce.Shared.Kernel;

namespace Ecommerce.Modules.Identity.Domain;

/// <summary>A phone with the restaurant app that gets order notifications for this customer (Firebase token).</summary>
public sealed class PushDevice : BaseEntity
{
    public Guid UserId { get; set; }
    public required string Token { get; set; }
    public required string Platform { get; set; }
    public DateTimeOffset LastSeenAt { get; set; } = DateTimeOffset.UtcNow;
}
