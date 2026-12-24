using Ecommerce.Modules.DineIn.Infrastructure;
using Ecommerce.Modules.DineIn.Options;
using Ecommerce.Shared.Infrastructure.Pricing;
using Ecommerce.Shared.Kernel;
using Microsoft.EntityFrameworkCore;

namespace Ecommerce.Modules.DineIn.Application;

/// <summary>A table's bill: what the guest pays and the GST inside or on top of it.</summary>
/// <param name="TaxableAmount">Value before GST (after discount): what CGST and SGST are worked out on.</param>
/// <param name="RoundOffAmount">Added to (or taken off) the exact total to reach a whole rupee.</param>
public sealed record DineInBillBreakdown(
    decimal Subtotal,
    decimal DiscountAmount,
    decimal TaxableAmount,
    decimal TaxAmount,
    decimal ServiceChargeAmount,
    decimal RoundOffAmount,
    decimal Total,
    bool PricesIncludeTax);

public static class DineInBillCalculator
{
    /// <summary>
    /// Works out the bill from the items' menu value and the bill discount.
    /// Prices that include GST: the GST is the part of the discounted value above the taxable value (₹550 at 5% = ₹523.81 + ₹26.19).
    /// Otherwise GST is added on top. A service charge is worked out on the value before GST.
    /// </summary>
    public static DineInBillBreakdown Compute(decimal subtotal, decimal discount, DineInBillingOptions rates)
    {
        // Clamped so a discount that was applied against a larger subtotal (e.g. before a round
        // was later cancelled) can never push the bill negative.
        var discountAmount = Math.Clamp(discount, 0m, Math.Max(subtotal, 0m));
        var gross = subtotal - discountAmount;
        var rate = rates.EffectiveTaxRatePercent;

        decimal taxable, tax;
        if (rates.PricesIncludeTax)
        {
            tax = IncludedTax.Of(gross, rate);
            taxable = gross - tax;
        }
        else
        {
            taxable = gross;
            tax = Math.Round(gross * rate / 100m, 2, MidpointRounding.AwayFromZero);
        }

        var serviceCharge = Math.Round(taxable * rates.ServiceChargePercent / 100m, 2, MidpointRounding.AwayFromZero);
        var exact = taxable + tax + serviceCharge;
        var total = rates.RoundOffTotal ? Math.Round(exact, 0, MidpointRounding.AwayFromZero) : exact;
        return new DineInBillBreakdown(subtotal, discountAmount, taxable, tax, serviceCharge, total - exact, total, rates.PricesIncludeTax);
    }
}

/// <summary>Running numbers for dine-in: daily tokens and the GST bill number.</summary>
public static class DineInNumbers
{
    private static readonly TimeSpan India = IndiaTime.Offset;

    /// <summary>The next token for the day (India time) of <paramref name="at"/>: 1, 2, 3 … from midnight.</summary>
    public static async Task<int> NextTokenAsync(DineInDbContext db, DateTimeOffset at, CancellationToken cancellationToken)
    {
        var day = DateOnly.FromDateTime(at.ToOffset(India).DateTime);
        // Row-locking upsert: two waiters opening tables at once get different tokens.
        var next = await db.Database.SqlQuery<int>($"""
            INSERT INTO dinein.token_sequences (day, last_number) VALUES ({day}, 1)
            ON CONFLICT (day) DO UPDATE SET last_number = token_sequences.last_number + 1
            RETURNING last_number AS "Value"
            """).ToListAsync(cancellationToken);
        return next[0];
    }

    /// <summary>DI/2627/00001: the next number in the financial year (April to March, India time) of the closing date.</summary>
    public static async Task<string> NextBillNumberAsync(DineInDbContext db, DateTimeOffset closedAt, CancellationToken cancellationToken)
    {
        var india = closedAt.ToOffset(India);
        var startYear = india.Month >= 4 ? india.Year : india.Year - 1;
        var fy = $"{startYear % 100:D2}{(startYear + 1) % 100:D2}";
        // Row-locking upsert: two tills closing bills at once get consecutive numbers, never the same one.
        var next = await db.Database.SqlQuery<int>($"""
            INSERT INTO dinein.bill_sequences (financial_year, last_number) VALUES ({fy}, 1)
            ON CONFLICT (financial_year) DO UPDATE SET last_number = bill_sequences.last_number + 1
            RETURNING last_number AS "Value"
            """).ToListAsync(cancellationToken);
        return $"DI/{fy}/{next[0]:D5}";
    }
}
