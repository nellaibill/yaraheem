namespace Ecommerce.Modules.Settings.Contracts;

public sealed record BillSettingsDto(
    string? ShopName,
    string? Tagline,
    string? Address,
    string? Phone,
    string? LogoDataUrl,
    string PaperSize,
    bool ShowCashier,
    bool ShowToken,
    bool GroupByCategory,
    bool ShowInclusiveNote,
    string? CopyLabel,
    string? FooterText);

public sealed record UpdateBillSettingsRequest(
    string? ShopName,
    string? Tagline,
    string? Address,
    string? Phone,
    string? LogoDataUrl,
    string PaperSize,
    bool ShowCashier,
    bool ShowToken,
    bool GroupByCategory,
    bool ShowInclusiveNote,
    string? CopyLabel,
    string? FooterText);
