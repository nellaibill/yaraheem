using Ecommerce.Shared.Infrastructure.Sms;

namespace Ecommerce.Shared.Infrastructure.Options;

public sealed class SmsOptions
{
    public const string SectionName = "Sms";

    /// <summary>Empty/unset means no SMS provider: texts are written to the log instead.</summary>
    public string? Msg91ApiKey { get; set; }

    /// <summary>Older single-template setting; still used for the OTP when Msg91OtpTemplateId is unset.</summary>
    public string? Msg91TemplateId { get; set; }

    public string? Msg91OtpTemplateId { get; set; }

    public string? Msg91OrderAcceptedTemplateId { get; set; }

    public string? Msg91OutForDeliveryTemplateId { get; set; }

    /// <summary>6-character DLT-registered sender id. MSG91's Flow templates carry their own, so this is informational.</summary>
    public string? Msg91SenderId { get; set; }

    /// <summary>SMS included in the restaurant's plan each month; the admin dashboard warns near it.</summary>
    public int MonthlyAllowance { get; set; } = 1500;

    public string? TemplateIdFor(SmsTemplate template) => template switch
    {
        SmsTemplate.Otp => Msg91OtpTemplateId ?? Msg91TemplateId,
        SmsTemplate.OrderAccepted => Msg91OrderAcceptedTemplateId,
        SmsTemplate.OrderOutForDelivery => Msg91OutForDeliveryTemplateId,
        _ => null,
    };
}
