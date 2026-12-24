using Ecommerce.Shared.Infrastructure.Pricing;
using Xunit;

namespace Ecommerce.Tests;

public class IncludedTaxTests
{
    [Theory]
    [InlineData(105, 5, 5)]          // Rs. 100 + 5% GST
    [InlineData(560, 5, 26.67)]      // 533.33 taxable + 26.67
    [InlineData(1180, 18, 180)]      // 18% slab, e.g. a hotel restaurant
    [InlineData(0.01, 5, 0)]
    public void Of_WorksTheTaxOutOfTheAmountPaid(decimal gross, decimal rate, decimal expected) =>
        Assert.Equal(expected, IncludedTax.Of(gross, rate));

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public void Of_NoRate_NoTax(decimal rate) => Assert.Equal(0m, IncludedTax.Of(500m, rate));

    [Fact]
    public void Of_NothingPaid_NoTax() => Assert.Equal(0m, IncludedTax.Of(0m, 5m));

    [Fact]
    public void Composition_ChargesNoTax()
    {
        var options = new RestaurantTaxOptions { TaxRatePercent = 5m, CompositionScheme = true, Gstin = "33AAACR1234A1Z5" };
        Assert.Equal(0m, options.EffectiveTaxRatePercent);
        Assert.Equal(5m, new RestaurantTaxOptions { TaxRatePercent = 5m, Gstin = "33AAACR1234A1Z5" }.EffectiveTaxRatePercent);
    }

    [Fact]
    public void NoGstin_NotRegistered_ChargesNoTax()
    {
        Assert.Equal(0m, new RestaurantTaxOptions { TaxRatePercent = 5m }.EffectiveTaxRatePercent);
        Assert.Equal(0m, new RestaurantTaxOptions { TaxRatePercent = 5m, Gstin = " " }.EffectiveTaxRatePercent);
        Assert.False(new RestaurantTaxOptions { TaxRatePercent = 5m }.ChargesGst);
    }
}
