using Ecommerce.Modules.Settings.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Ecommerce.Modules.Settings.Infrastructure.Configurations;

public sealed class SmsLogEntryConfiguration : IEntityTypeConfiguration<SmsLogEntry>
{
    public void Configure(EntityTypeBuilder<SmsLogEntry> builder)
    {
        builder.ToTable("sms_log");
        builder.HasKey(e => e.Id);
        builder.Property(e => e.Template).IsRequired().HasMaxLength(40);
        builder.Property(e => e.PhoneLast4).IsRequired().HasMaxLength(4);
        builder.Property(e => e.Status).IsRequired().HasMaxLength(20);
        builder.Property(e => e.Error).HasMaxLength(300);
        builder.HasIndex(e => e.CreatedAt);
    }
}
