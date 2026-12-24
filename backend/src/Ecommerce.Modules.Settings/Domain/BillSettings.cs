using Ecommerce.Shared.Kernel;

namespace Ecommerce.Modules.Settings.Domain;

/// <summary>
/// Singleton row: how printed bills look (shop details, logo, paper, what to show). Read by every bill and invoice page,
/// written only by Admin. GST details (GSTIN, FSSAI, rate) stay in the DineInBilling settings.
/// </summary>
public sealed class BillSettings : BaseEntity
{
    public string? ShopName { get; set; }

    /// <summary>A second line under the name, e.g. the name or a slogan in Tamil.</summary>
    public string? Tagline { get; set; }

    public string? Address { get; set; }
    public string? Phone { get; set; }

    /// <summary>The logo as a data: URL (PNG, JPEG or WebP), so it prints without the internet.</summary>
    public string? LogoDataUrl { get; set; }

    /// <summary>"80mm", "58mm" or "A4".</summary>
    public string PaperSize { get; set; } = "80mm";

    public bool ShowCashier { get; set; } = true;
    public bool ShowToken { get; set; } = true;
    public bool GroupByCategory { get; set; }
    public bool ShowInclusiveNote { get; set; } = true;

    /// <summary>Printed under the title, e.g. "Customer Copy". Empty prints nothing.</summary>
    public string? CopyLabel { get; set; }

    public string? FooterText { get; set; }

    public Guid? UpdatedByUserId { get; set; }
    public string? UpdatedByEmail { get; set; }
}
