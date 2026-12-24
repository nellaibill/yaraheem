using Ecommerce.Modules.Settings.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Ecommerce.Modules.Settings.Infrastructure.Configurations;

public sealed class BillSettingsConfiguration : IEntityTypeConfiguration<BillSettings>
{
    public void Configure(EntityTypeBuilder<BillSettings> builder)
    {
        builder.ToTable("bill_settings");
        builder.HasKey(e => e.Id);

        builder.Property(e => e.ShopName).HasMaxLength(120);
        builder.Property(e => e.Tagline).HasMaxLength(120);
        builder.Property(e => e.Address).HasMaxLength(300);
        builder.Property(e => e.Phone).HasMaxLength(60);
        builder.Property(e => e.PaperSize).IsRequired().HasMaxLength(10);
        builder.Property(e => e.CopyLabel).HasMaxLength(40);
        builder.Property(e => e.FooterText).HasMaxLength(500);
        builder.Property(e => e.UpdatedByEmail).HasMaxLength(256);
    }
}
