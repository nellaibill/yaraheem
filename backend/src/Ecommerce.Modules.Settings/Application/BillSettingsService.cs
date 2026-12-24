using Ecommerce.Modules.Settings.Contracts;
using Ecommerce.Modules.Settings.Domain;
using Ecommerce.Modules.Settings.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Ecommerce.Modules.Settings.Application;

public interface IBillSettingsService
{
    Task<BillSettingsDto> GetAsync(CancellationToken cancellationToken);
    Task<BillSettingsDto> UpdateAsync(UpdateBillSettingsRequest request, Guid? updatedByUserId, string? updatedByEmail, CancellationToken cancellationToken);

    /// <summary>Plain-language problems with a request, or none.</summary>
    IReadOnlyList<string> Validate(UpdateBillSettingsRequest request);
}

/// <summary>How bills print. One row; defaults until the first save.</summary>
public sealed class BillSettingsService(SettingsDbContext db) : IBillSettingsService
{
    public static readonly string[] PaperSizes = ["80mm", "58mm", "A4"];
    private static readonly string[] LogoPrefixes = ["data:image/png;base64,", "data:image/jpeg;base64,", "data:image/webp;base64,"];

    // About 300 KB of image once decoded: plenty for a bill logo, small enough to load with every bill.
    public const int MaxLogoLength = 400_000;

    public async Task<BillSettingsDto> GetAsync(CancellationToken cancellationToken)
    {
        var entity = await db.BillSettings.AsNoTracking().FirstOrDefaultAsync(cancellationToken);
        return ToDto(entity ?? new BillSettings());
    }

    public IReadOnlyList<string> Validate(UpdateBillSettingsRequest r)
    {
        var errors = new List<string>();
        if (!PaperSizes.Contains(r.PaperSize))
        {
            errors.Add("Paper size must be 80mm, 58mm or A4.");
        }

        void Max(string? value, int max, string label)
        {
            if (value is not null && value.Trim().Length > max)
            {
                errors.Add($"{label} can be at most {max} characters.");
            }
        }

        Max(r.ShopName, 120, "Shop name");
        Max(r.Tagline, 120, "Tagline");
        Max(r.Address, 300, "Address");
        Max(r.Phone, 60, "Phone");
        Max(r.CopyLabel, 40, "Copy label");
        Max(r.FooterText, 500, "Footer");

        if (!string.IsNullOrEmpty(r.LogoDataUrl))
        {
            if (!LogoPrefixes.Any(p => r.LogoDataUrl.StartsWith(p, StringComparison.Ordinal)))
            {
                errors.Add("The logo must be a PNG, JPEG or WebP picture.");
            }
            else if (r.LogoDataUrl.Length > MaxLogoLength)
            {
                errors.Add("The logo is too large. Use a picture under 300 KB.");
            }
        }

        return errors;
    }

    public async Task<BillSettingsDto> UpdateAsync(UpdateBillSettingsRequest r, Guid? updatedByUserId, string? updatedByEmail, CancellationToken cancellationToken)
    {
        var entity = await db.BillSettings.FirstOrDefaultAsync(cancellationToken);
        if (entity is null)
        {
            entity = new BillSettings();
            db.BillSettings.Add(entity);
        }

        entity.ShopName = Clean(r.ShopName);
        entity.Tagline = Clean(r.Tagline);
        entity.Address = Clean(r.Address);
        entity.Phone = Clean(r.Phone);
        entity.LogoDataUrl = string.IsNullOrEmpty(r.LogoDataUrl) ? null : r.LogoDataUrl;
        entity.PaperSize = r.PaperSize;
        entity.ShowCashier = r.ShowCashier;
        entity.ShowToken = r.ShowToken;
        entity.GroupByCategory = r.GroupByCategory;
        entity.ShowInclusiveNote = r.ShowInclusiveNote;
        entity.CopyLabel = Clean(r.CopyLabel);
        entity.FooterText = Clean(r.FooterText);
        entity.UpdatedByUserId = updatedByUserId;
        entity.UpdatedByEmail = updatedByEmail;

        await db.SaveChangesAsync(cancellationToken);
        return ToDto(entity);
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static BillSettingsDto ToDto(BillSettings e) => new(
        e.ShopName, e.Tagline, e.Address, e.Phone, e.LogoDataUrl, e.PaperSize, e.ShowCashier, e.ShowToken,
        e.GroupByCategory, e.ShowInclusiveNote, e.CopyLabel, e.FooterText);
}
