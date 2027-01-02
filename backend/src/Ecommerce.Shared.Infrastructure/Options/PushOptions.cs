namespace Ecommerce.Shared.Infrastructure.Options;

/// <summary>
/// App notifications through Firebase Cloud Messaging. ServiceAccountPath points to the Firebase
/// service account JSON file on the server (Firebase console → Project settings → Service accounts →
/// Generate new private key). Keep that file out of git. Unset means no app notifications.
/// </summary>
public sealed class PushOptions
{
    public const string SectionName = "Push";

    public string? ServiceAccountPath { get; set; }
}
