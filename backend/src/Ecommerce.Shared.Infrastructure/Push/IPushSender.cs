namespace Ecommerce.Shared.Infrastructure.Push;

public interface IPushSender
{
    /// <summary>False when no Firebase service account is set up: the app then does not ask for notifications.</summary>
    bool IsConfigured { get; }

    Task<PushResult> SendAsync(IReadOnlyList<string> deviceTokens, PushMessage message, CancellationToken cancellationToken);
}

/// <param name="Url">The app page to open when the notification is tapped, e.g. /orders/{id}.</param>
public sealed record PushMessage(string Title, string Body, string? Url = null);

/// <param name="Delivered">Devices Firebase accepted the message for.</param>
/// <param name="InvalidTokens">Tokens Firebase no longer knows (app removed or signed out): forget them.</param>
public sealed record PushResult(int Delivered, IReadOnlyList<string> InvalidTokens)
{
    public static readonly PushResult None = new(0, []);
}
