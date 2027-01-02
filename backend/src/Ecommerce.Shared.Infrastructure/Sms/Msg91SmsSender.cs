using System.Net.Http.Json;
using Ecommerce.Shared.Infrastructure.Options;
using Ecommerce.Shared.Infrastructure.Settings;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Ecommerce.Shared.Infrastructure.Sms;

/// <summary>
/// Sender against MSG91's Flow API (https://control.msg91.com/api/v5/flow). Credentials are resolved
/// per call: a database override set on the admin Integration Settings page (IIntegrationSettingsStore)
/// wins, falling back to Sms:* in configuration. Each <see cref="SmsTemplate"/> has its own DLT template
/// in MSG91, whose variables are named VAR1, VAR2... in order. Without a key or the template's id the text
/// goes to the application log instead. Every attempt is recorded (ISmsLog) for the monthly count.
/// Check the request shape against MSG91's current docs when the live account is set up.
/// </summary>
public sealed class Msg91SmsSender(
    HttpClient httpClient,
    IOptions<SmsOptions> options,
    IIntegrationSettingsStore settingsStore,
    ISmsLog smsLog,
    ILogger<Msg91SmsSender> logger) : ISmsSender
{
    public async Task<SmsSendStatus> SendAsync(string toPhoneNumber, SmsTemplate template, IReadOnlyList<string> values, CancellationToken cancellationToken)
    {
        var (status, error) = await TrySendAsync(toPhoneNumber, template, values, cancellationToken);
        try
        {
            await smsLog.RecordAsync(template, toPhoneNumber, status, error, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Could not record the SMS in the usage log.");
        }
        return status;
    }

    private async Task<(SmsSendStatus Status, string? Error)> TrySendAsync(string toPhoneNumber, SmsTemplate template, IReadOnlyList<string> values, CancellationToken cancellationToken)
    {
        var configured = options.Value;
        var apiKey = await settingsStore.GetOverrideAsync("Sms:Msg91ApiKey", cancellationToken) ?? configured.Msg91ApiKey;
        var templateKey = SmsTemplates.TemplateIdKey(template);
        var templateId = await settingsStore.GetOverrideAsync(templateKey, cancellationToken) ?? configured.TemplateIdFor(template);

        if (string.IsNullOrWhiteSpace(apiKey) || string.IsNullOrWhiteSpace(templateId))
        {
            logger.LogInformation(
                "SMS not set up ({Key}) — logging instead of sending. To={ToPhoneNumber}\n{Message}",
                string.IsNullOrWhiteSpace(apiKey) ? "Sms:Msg91ApiKey" : templateKey, toPhoneNumber, SmsTemplates.Render(template, values));
            return (SmsSendStatus.NotConfigured, null);
        }

        var recipient = new Dictionary<string, string> { ["mobiles"] = $"91{toPhoneNumber}" };
        for (var i = 0; i < values.Count; i++) recipient[$"VAR{i + 1}"] = values[i];
        var payload = new { template_id = templateId, short_url = "0", recipients = new[] { recipient } };

        using var request = new HttpRequestMessage(HttpMethod.Post, "https://control.msg91.com/api/v5/flow")
        {
            Content = JsonContent.Create(payload),
        };
        request.Headers.Add("authkey", apiKey);

        try
        {
            var response = await httpClient.SendAsync(request, cancellationToken);
            if (response.IsSuccessStatusCode) return (SmsSendStatus.Sent, null);
            var body = await response.Content.ReadAsStringAsync(cancellationToken);
            logger.LogError("MSG91 SMS send failed. Status={Status} Body={Body}", response.StatusCode, body);
            return (SmsSendStatus.Failed, $"{(int)response.StatusCode}: {Truncate(body)}");
        }
        catch (HttpRequestException ex)
        {
            logger.LogError(ex, "MSG91 could not be reached.");
            return (SmsSendStatus.Failed, Truncate(ex.Message));
        }
    }

    private static string Truncate(string text) => text.Length <= 250 ? text : text[..250];
}
