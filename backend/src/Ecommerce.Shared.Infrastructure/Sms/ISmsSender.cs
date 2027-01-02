namespace Ecommerce.Shared.Infrastructure.Sms;

public interface ISmsSender
{
    /// <param name="toPhoneNumber">10-digit Indian mobile number, no country code prefix.</param>
    /// <param name="values">The template's values in order (see <see cref="SmsTemplate"/>).</param>
    Task<SmsSendStatus> SendAsync(string toPhoneNumber, SmsTemplate template, IReadOnlyList<string> values, CancellationToken cancellationToken);
}

public enum SmsSendStatus
{
    Sent,
    Failed,
    /// <summary>No MSG91 key or template id: written to the log instead (demo and test installs).</summary>
    NotConfigured,
}

/// <summary>Every SMS attempt, for the monthly count on the admin dashboard.</summary>
public interface ISmsLog
{
    Task RecordAsync(SmsTemplate template, string toPhoneNumber, SmsSendStatus status, string? error, CancellationToken cancellationToken);

    Task<SmsUsage> GetUsageAsync(DateTimeOffset since, CancellationToken cancellationToken);
}

public sealed record SmsUsage(int Sent, int Failed, int NotConfigured);
