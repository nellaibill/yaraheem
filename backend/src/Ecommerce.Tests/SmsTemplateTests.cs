using Ecommerce.Shared.Infrastructure.Options;
using Ecommerce.Shared.Infrastructure.Sms;
using Xunit;

namespace Ecommerce.Tests;

/// <summary>Only three texts go by SMS, each with its own DLT template; the log shows them as the customer reads them.</summary>
public class SmsTemplateTests
{
    [Fact]
    public void Values_fill_the_DLT_wording_in_order()
    {
        Assert.Equal("123456 is your OTP to sign in to Test Kitchen. It is valid for 5 minutes. Do not share it with anyone.",
            SmsTemplates.Render(SmsTemplate.Otp, ["123456", "Test Kitchen"]));
        Assert.Equal("Your order ORD-1 from Test Kitchen is out for delivery.",
            SmsTemplates.Render(SmsTemplate.OrderOutForDelivery, ["ORD-1", "Test Kitchen"]));
    }

    [Fact]
    public void Every_template_has_wording_and_its_own_setting()
    {
        var keys = Enum.GetValues<SmsTemplate>().Select(SmsTemplates.TemplateIdKey).ToList();
        Assert.Equal(keys.Count, keys.Distinct().Count());
        Assert.All(Enum.GetValues<SmsTemplate>(), t => Assert.Contains("{#var#}", SmsTemplates.DltWording[t]));
    }

    [Fact]
    public void The_old_single_template_setting_still_covers_the_OTP_only()
    {
        var options = new SmsOptions { Msg91TemplateId = "old" };
        Assert.Equal("old", options.TemplateIdFor(SmsTemplate.Otp));
        Assert.Null(options.TemplateIdFor(SmsTemplate.OrderAccepted));
    }
}
