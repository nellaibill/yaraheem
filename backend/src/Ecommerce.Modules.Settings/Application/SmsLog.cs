using Ecommerce.Modules.Settings.Domain;
using Ecommerce.Modules.Settings.Infrastructure;
using Ecommerce.Shared.Infrastructure.Settings;
using Ecommerce.Shared.Infrastructure.Sms;
using Microsoft.EntityFrameworkCore;

namespace Ecommerce.Modules.Settings.Application;

public sealed class SmsLog(SettingsDbContext db) : ISmsLog
{
    public async Task RecordAsync(SmsTemplate template, string toPhoneNumber, SmsSendStatus status, string? error, CancellationToken cancellationToken)
    {
        db.SmsLog.Add(new SmsLogEntry
        {
            Template = template.ToString(),
            PhoneLast4 = toPhoneNumber.Length >= 4 ? toPhoneNumber[^4..] : toPhoneNumber,
            Status = status.ToString(),
            Error = error is { Length: > 300 } ? error[..300] : error,
        });
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<SmsUsage> GetUsageAsync(DateTimeOffset since, CancellationToken cancellationToken)
    {
        var counts = await db.SmsLog.AsNoTracking()
            .Where(e => e.CreatedAt >= since)
            .GroupBy(e => e.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);
        int CountOf(SmsSendStatus status) => counts.FirstOrDefault(c => c.Status == status.ToString())?.Count ?? 0;
        return new SmsUsage(CountOf(SmsSendStatus.Sent), CountOf(SmsSendStatus.Failed), CountOf(SmsSendStatus.NotConfigured));
    }
}

/// <summary>The restaurant name from the bill settings, for SMS and app notifications.</summary>
public sealed class ShopIdentity(SettingsDbContext db) : IShopIdentity
{
    public async Task<string> GetShopNameAsync(CancellationToken cancellationToken)
    {
        var name = await db.BillSettings.AsNoTracking().Select(b => b.ShopName).FirstOrDefaultAsync(cancellationToken);
        return string.IsNullOrWhiteSpace(name) ? "the restaurant" : name.Trim();
    }
}
