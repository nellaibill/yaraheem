namespace Ecommerce.Shared.Infrastructure.Pricing;

/// <summary>
/// The restaurant's GST settings as online orders need them. Read from the same "DineInBilling" section the dine-in bill
/// uses, so one registration, one rate and one composition switch cover both.
/// </summary>
public sealed class RestaurantTaxOptions
{
    public const string SectionName = "DineInBilling";

    public decimal TaxRatePercent { get; set; } = 5m;
    public bool CompositionScheme { get; set; }
    public string? Gstin { get; set; }
    public string? FssaiLicenseNumber { get; set; }
    public string SacCode { get; set; } = "996331";

    /// <summary>Only a GST-registered restaurant on the regular scheme collects GST; without a GSTIN there is none.</summary>
    public bool ChargesGst => !CompositionScheme && !string.IsNullOrWhiteSpace(Gstin);

    public decimal EffectiveTaxRatePercent => ChargesGst ? TaxRatePercent : 0m;
}

/// <summary>
/// Online menu prices include GST: the tax is worked out of what the customer pays, never added on top, so checkout
/// totals and payments are unchanged. Delivery by the restaurant is part of the same supply and taxed at the same rate.
/// </summary>
public static class IncludedTax
{
    public static decimal Of(decimal grossAmount, decimal ratePercent) =>
        ratePercent <= 0 || grossAmount <= 0
            ? 0m
            : Math.Round(grossAmount - grossAmount * 100m / (100m + ratePercent), 2, MidpointRounding.AwayFromZero);
}
