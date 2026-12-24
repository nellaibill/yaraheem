using Ecommerce.Modules.DineIn.Application;
using Ecommerce.Modules.DineIn.Options;
using Ecommerce.Modules.Settings.Application;
using Ecommerce.Modules.Settings.Contracts;
using Xunit;

namespace Ecommerce.Tests;

public class DineInBillCalculatorTests
{
    private static DineInBillingOptions Rates(bool inclusive = true, bool roundOff = true, decimal service = 0, bool composition = false, string? gstin = "33AAACR1234A1Z5") =>
        new() { TaxRatePercent = 5m, PricesIncludeTax = inclusive, RoundOffTotal = roundOff, ServiceChargePercent = service, CompositionScheme = composition, Gstin = gstin };

    [Fact]
    public void PricesIncludeGst_GuestPaysTheMenuPrice_GstIsInsideIt()
    {
        // Two meals at 175 and one gobi manchurian at 200, as on a Tirunelveli restaurant bill.
        var bill = DineInBillCalculator.Compute(550m, 0m, Rates());

        Assert.Equal(523.81m, bill.TaxableAmount);
        Assert.Equal(26.19m, bill.TaxAmount);
        Assert.Equal(550m, bill.Total);
        Assert.Equal(0m, bill.RoundOffAmount);
        Assert.True(bill.PricesIncludeTax);
    }

    [Fact]
    public void GstOnTop_AddsFivePercent()
    {
        var bill = DineInBillCalculator.Compute(560m, 0m, Rates(inclusive: false));

        Assert.Equal(560m, bill.TaxableAmount);
        Assert.Equal(28m, bill.TaxAmount);
        Assert.Equal(588m, bill.Total);
    }

    [Fact]
    public void RoundOff_TakesTheTotalToAWholeRupee()
    {
        // 190 + 9.50 GST = 199.50, billed as 200 with +0.50 round off.
        var bill = DineInBillCalculator.Compute(190m, 0m, Rates(inclusive: false));

        Assert.Equal(200m, bill.Total);
        Assert.Equal(0.50m, bill.RoundOffAmount);
        Assert.Equal(bill.Total, bill.TaxableAmount + bill.TaxAmount + bill.ServiceChargeAmount + bill.RoundOffAmount);
    }

    [Fact]
    public void RoundOffSwitchedOff_KeepsThePaise()
    {
        var bill = DineInBillCalculator.Compute(190m, 0m, Rates(inclusive: false, roundOff: false));

        Assert.Equal(199.50m, bill.Total);
        Assert.Equal(0m, bill.RoundOffAmount);
    }

    [Fact]
    public void Discount_IsTakenOffBeforeGst()
    {
        var bill = DineInBillCalculator.Compute(600m, 50m, Rates());

        Assert.Equal(50m, bill.DiscountAmount);
        Assert.Equal(26.19m, bill.TaxAmount);
        Assert.Equal(550m, bill.Total);
    }

    [Fact]
    public void Discount_LargerThanTheBill_NeverMakesItNegative()
    {
        var bill = DineInBillCalculator.Compute(100m, 500m, Rates());

        Assert.Equal(100m, bill.DiscountAmount);
        Assert.Equal(0m, bill.Total);
    }

    [Fact]
    public void ServiceCharge_IsOnTheValueBeforeGst()
    {
        var bill = DineInBillCalculator.Compute(525m, 0m, Rates(service: 10m));

        Assert.Equal(500m, bill.TaxableAmount);
        Assert.Equal(25m, bill.TaxAmount);
        Assert.Equal(50m, bill.ServiceChargeAmount);
        Assert.Equal(575m, bill.Total);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("  ")]
    public void NoGstin_NotRegistered_ChargesNoGst(string? gstin)
    {
        // A restaurant that isn't GST-registered may not collect GST: the guest pays the menu price, with no tax inside it.
        var inclusive = DineInBillCalculator.Compute(550m, 0m, Rates(gstin: gstin));
        Assert.Equal((550m, 0m, 550m), (inclusive.TaxableAmount, inclusive.TaxAmount, inclusive.Total));
        var onTop = DineInBillCalculator.Compute(550m, 0m, Rates(inclusive: false, gstin: gstin));
        Assert.Equal((0m, 550m), (onTop.TaxAmount, onTop.Total));
    }

    [Fact]
    public void CompositionScheme_ChargesNoGst()
    {
        var bill = DineInBillCalculator.Compute(550m, 0m, Rates(composition: true));

        Assert.Equal(0m, bill.TaxAmount);
        Assert.Equal(550m, bill.TaxableAmount);
        Assert.Equal(550m, bill.Total);
    }

    private static UpdateBillSettingsRequest Settings(string paper = "80mm", string? logo = null, string? copy = null) =>
        new("Sri Madhuram", "ஸ்ரீ மதுரம்", "Salai Street, Tirunelveli", "94422 04091", logo, paper, true, true, true, true, copy, "Thanks");

    [Fact]
    public void BillSettings_AcceptsTamilAndTheThreePaperSizes()
    {
        var service = new BillSettingsService(null!);
        Assert.Empty(service.Validate(Settings("80mm")));
        Assert.Empty(service.Validate(Settings("58mm")));
        Assert.Empty(service.Validate(Settings("A4", logo: "data:image/png;base64,iVBORw0KGgo=", copy: "Customer Copy")));
    }

    [Theory]
    [InlineData("A5", null, "Paper size")]
    [InlineData("80mm", "data:text/html;base64,PHNjcmlwdD4=", "PNG, JPEG or WebP")]
    [InlineData("80mm", "javascript:alert(1)", "PNG, JPEG or WebP")]
    public void BillSettings_RefusesOddPaperAndNonPictureLogos(string paper, string? logo, string expected)
    {
        var errors = new BillSettingsService(null!).Validate(Settings(paper, logo));
        Assert.Contains(errors, e => e.Contains(expected));
    }

    [Fact]
    public void BillSettings_RefusesAHugeLogo()
    {
        var logo = "data:image/png;base64," + new string('A', BillSettingsService.MaxLogoLength);
        Assert.Contains(new BillSettingsService(null!).Validate(Settings(logo: logo)), e => e.Contains("too large"));
    }
}
