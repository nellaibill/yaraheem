namespace Ecommerce.Shared.Infrastructure.Sms;

/// <summary>
/// The only texts this app sends by SMS. India needs each one registered on DLT (with the sender ID)
/// before MSG91 will deliver it, so the wording below is exactly what to register: {#var#} marks each value.
/// Everything else (order placed, preparing, delivered, cancelled) goes by free app notification only.
/// </summary>
public enum SmsTemplate
{
    /// <summary>Values: code, restaurant name.</summary>
    Otp,

    /// <summary>Values: order number, restaurant name.</summary>
    OrderAccepted,

    /// <summary>Values: order number, restaurant name.</summary>
    OrderOutForDelivery,
}

public static class SmsTemplates
{
    public static readonly IReadOnlyDictionary<SmsTemplate, string> DltWording = new Dictionary<SmsTemplate, string>
    {
        [SmsTemplate.Otp] = "{#var#} is your OTP to sign in to {#var#}. It is valid for 5 minutes. Do not share it with anyone.",
        [SmsTemplate.OrderAccepted] = "Your order {#var#} from {#var#} is accepted and is being prepared.",
        [SmsTemplate.OrderOutForDelivery] = "Your order {#var#} from {#var#} is out for delivery.",
    };

    /// <summary>Configuration key (also settable on the admin Integration Settings page) holding MSG91's template id.</summary>
    public static string TemplateIdKey(SmsTemplate template) => template switch
    {
        SmsTemplate.Otp => "Sms:Msg91OtpTemplateId",
        SmsTemplate.OrderAccepted => "Sms:Msg91OrderAcceptedTemplateId",
        SmsTemplate.OrderOutForDelivery => "Sms:Msg91OutForDeliveryTemplateId",
        _ => throw new ArgumentOutOfRangeException(nameof(template)),
    };

    /// <summary>The text as the customer reads it, for the log when no SMS provider is set up.</summary>
    public static string Render(SmsTemplate template, IReadOnlyList<string> values)
    {
        var text = DltWording[template];
        foreach (var value in values)
        {
            var at = text.IndexOf("{#var#}", StringComparison.Ordinal);
            if (at < 0) break;
            text = string.Concat(text.AsSpan(0, at), value, text.AsSpan(at + "{#var#}".Length));
        }
        return text;
    }
}
