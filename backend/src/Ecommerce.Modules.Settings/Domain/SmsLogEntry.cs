using Ecommerce.Shared.Kernel;

namespace Ecommerce.Modules.Settings.Domain;

/// <summary>One SMS attempt (when = CreatedAt), for the monthly count. Only the number's last 4 digits are kept.</summary>
public sealed class SmsLogEntry : BaseEntity
{
    public required string Template { get; set; }
    public required string PhoneLast4 { get; set; }
    public required string Status { get; set; }
    public string? Error { get; set; }
}
