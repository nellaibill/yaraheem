using Ecommerce.Shared.Infrastructure.Options;
using Ecommerce.Shared.Infrastructure.Settings;
using Ecommerce.Shared.Infrastructure.Sms;
using Ecommerce.Shared.Kernel;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Options;

namespace Ecommerce.Modules.Settings.Endpoints;

/// <param name="Sent">SMS MSG91 accepted this month (what the restaurant's plan pays for).</param>
/// <param name="NotSent">Would have gone, but SMS is not set up yet (written to the log).</param>
/// <param name="Allowance">SMS included in the plan each month.</param>
/// <param name="Templates">The DLT wording for each text, to register before going live.</param>
public sealed record SmsUsageDto(int Sent, int Failed, int NotSent, int Allowance, bool Configured, string Month, IReadOnlyList<SmsTemplateDto> Templates);

public sealed record SmsTemplateDto(string Name, string DltWording, bool HasTemplateId);

public static class SmsUsageEndpoints
{
    public static IEndpointRouteBuilder MapAdminSmsUsageEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/admin/settings/sms-usage", async (
            ISmsLog smsLog,
            IIntegrationSettingsStore store,
            IOptions<SmsOptions> options,
            CancellationToken cancellationToken) =>
        {
            // The month as the restaurant counts it (India time).
            var india = TimeSpan.FromHours(5.5);
            var now = DateTimeOffset.UtcNow.ToOffset(india);
            var monthStart = new DateTimeOffset(now.Year, now.Month, 1, 0, 0, 0, india);
            var usage = await smsLog.GetUsageAsync(monthStart.ToUniversalTime(), cancellationToken);

            var configured = options.Value;
            var allowanceText = await store.GetOverrideAsync("Sms:MonthlyAllowance", cancellationToken);
            var allowance = int.TryParse(allowanceText, out var overridden) && overridden > 0 ? overridden : configured.MonthlyAllowance;
            var hasKey = !string.IsNullOrWhiteSpace(await store.GetOverrideAsync("Sms:Msg91ApiKey", cancellationToken) ?? configured.Msg91ApiKey);

            var templates = new List<SmsTemplateDto>();
            foreach (var template in Enum.GetValues<SmsTemplate>())
            {
                var id = await store.GetOverrideAsync(SmsTemplates.TemplateIdKey(template), cancellationToken) ?? configured.TemplateIdFor(template);
                templates.Add(new SmsTemplateDto(template.ToString(), SmsTemplates.DltWording[template], !string.IsNullOrWhiteSpace(id)));
            }

            var dto = new SmsUsageDto(usage.Sent, usage.Failed, usage.NotConfigured, allowance, hasKey && templates.All(t => t.HasTemplateId),
                now.ToString("MMMM yyyy"), templates);
            return Results.Ok(ApiResponse<SmsUsageDto>.SuccessResponse(dto));
        })
        .WithTags("IntegrationSettings")
        .RequireAuthorization("AdminOnly")
        .WithSummary("SMS sent this month against the plan's allowance, and whether each DLT template is set up.");

        return app;
    }
}
