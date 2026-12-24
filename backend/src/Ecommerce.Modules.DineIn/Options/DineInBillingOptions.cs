namespace Ecommerce.Modules.DineIn.Options;

/// <summary>Configurable rates applied on top of the item subtotal when computing a table's bill.</summary>
public sealed class DineInBillingOptions
{
    public const string SectionName = "DineInBilling";

    public decimal TaxRatePercent { get; set; } = 5m;
    public decimal ServiceChargePercent { get; set; }

    /// <summary>
    /// Printed on every bill. Leave empty only if the restaurant is not GST-registered: it may not collect GST, so its
    /// bills carry no tax and are titled just "Bill".
    /// </summary>
    public string? Gstin { get; set; }

    /// <summary>FSSAI licence number: food businesses must print it on bills.</summary>
    public string? FssaiLicenseNumber { get; set; }

    /// <summary>SAC code of the service printed on the bill: 996331 = restaurant food and beverage service.</summary>
    public string SacCode { get; set; } = "996331";

    /// <summary>
    /// Composition scheme: the restaurant pays tax on its turnover itself and may not collect GST from guests. Bills carry
    /// no tax and are titled "Bill of Supply". Applies to online orders too.
    /// </summary>
    public bool CompositionScheme { get; set; }

    /// <summary>
    /// Menu prices already include GST (the usual Indian menu, and how online orders are priced): the bill shows the
    /// menu price and works out the GST inside it. When false, GST is added on top of the menu price.
    /// </summary>
    public bool PricesIncludeTax { get; set; } = true;

    /// <summary>Round the bill total to the nearest rupee and show the difference as "Round off".</summary>
    public bool RoundOffTotal { get; set; } = true;

    /// <summary>Only a GST-registered restaurant on the regular scheme collects GST.</summary>
    public bool ChargesGst => !CompositionScheme && !string.IsNullOrWhiteSpace(Gstin);

    /// <summary>The rate actually charged: none under the composition scheme or without a GSTIN.</summary>
    public decimal EffectiveTaxRatePercent => ChargesGst ? TaxRatePercent : 0m;
}
