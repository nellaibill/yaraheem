using Ecommerce.Modules.DineIn.Domain;
using Ecommerce.Modules.DineIn.Infrastructure;
using Ecommerce.Modules.Orders.Domain;
using Ecommerce.Modules.Orders.Infrastructure;
using Ecommerce.Modules.Payments.Domain;
using Ecommerce.Modules.Payments.Infrastructure;
using Ecommerce.Shared.Kernel;
using Ecommerce.Shared.Kernel.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace Ecommerce.Api.Endpoints;

public sealed record SalesDay(DateOnly Date, int DineInBills, decimal DineInTaxable, decimal DineInTax, decimal ServiceCharge, decimal DineInTotal,
    int OnlineOrders, decimal OnlineTaxable, decimal OnlineTax, decimal OnlineTotal, decimal Total);

public sealed record PaymentSplit(string Channel, string Method, int Count, decimal Amount);

/// <summary>
/// Day-wise sales for the owner and the accountant: dine-in bills and online orders, taxable value and GST (CGST + SGST,
/// the restaurant supplies within its state), and how the money came in. Days run midnight to midnight, India time.
/// </summary>
public sealed record SalesSummary(DateOnly From, DateOnly To, List<SalesDay> Days, SalesDay Totals, decimal Cgst, decimal Sgst,
    List<PaymentSplit> Payments, string? FirstBillNumber, string? LastBillNumber, int CancelledOrders, decimal CancelledValue);

// Reads the DineIn, Orders and Payments modules together, so it lives in the composition root.
public static class AdminReportEndpoints
{
    private static readonly TimeSpan India = IndiaTime.Offset;

    public static IEndpointRouteBuilder MapAdminReportEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin/reports").WithTags("Admin Reports").RequireAuthorization("AdminOnly");

        group.MapGet("/sales-summary", async (DateOnly from, DateOnly to, DineInDbContext dineIn, OrdersDbContext orders, PaymentsDbContext payments,
            CancellationToken ct) =>
        {
            if (to < from) throw new DomainValidationException(new Dictionary<string, string[]> { ["to"] = ["The end date is before the start date."] });
            if (to.DayNumber - from.DayNumber > 366)
                throw new DomainValidationException(new Dictionary<string, string[]> { ["to"] = ["Choose at most a year at a time."] });
            return Results.Ok(ApiResponse<SalesSummary>.SuccessResponse(await SummaryAsync(from, to, dineIn, orders, payments, ct)));
        });

        return app;
    }

    private static async Task<SalesSummary> SummaryAsync(DateOnly from, DateOnly to, DineInDbContext dineIn, OrdersDbContext orders,
        PaymentsDbContext payments, CancellationToken ct)
    {
        // Npgsql takes only UTC offsets: India midnight, expressed in UTC.
        var start = new DateTimeOffset(from.ToDateTime(TimeOnly.MinValue), India).ToUniversalTime();
        var end = new DateTimeOffset(to.AddDays(1).ToDateTime(TimeOnly.MinValue), India).ToUniversalTime();
        DateOnly Day(DateTimeOffset t) => DateOnly.FromDateTime(t.ToOffset(India).DateTime);

        var bills = await dineIn.TableSessions.AsNoTracking()
            // A table freed with nothing ordered has no bill number and no total: it is not a sale.
            .Where(s => s.Status == TableSessionStatus.Closed && s.ClosedAt >= start && s.ClosedAt < end
                        && (s.BillNumber != null || s.TotalAmount != 0))
            .Select(s => new { s.Id, s.ClosedAt, s.BillNumber, s.Subtotal, s.DiscountAmount, s.TaxAmount, s.ServiceChargeAmount, s.TotalAmount, s.PricesIncludeTax })
            .ToListAsync(ct);
        var billIds = bills.Select(b => b.Id).ToList();
        var billPayments = await dineIn.DineInPayments.AsNoTracking()
            .Where(p => billIds.Contains(p.TableSessionId) && p.Status == DineInPaymentStatus.Paid)
            .GroupBy(p => p.Method).Select(g => new { Method = g.Key, Count = g.Count(), Amount = g.Sum(p => p.Amount) })
            .ToListAsync(ct);

        var placed = await orders.Orders.AsNoTracking()
            .Where(o => o.CreatedAt >= start && o.CreatedAt < end)
            .Select(o => new { o.Id, o.CreatedAt, o.Status, o.Total, o.TaxAmount })
            .ToListAsync(ct);
        var live = placed.Where(o => o.Status != OrderStatus.Cancelled).ToList();
        var liveIds = live.Select(o => o.Id).ToList();
        var orderMethods = await payments.PaymentTransactions.AsNoTracking()
            .Where(p => liveIds.Contains(p.OrderId) && p.Status != PaymentStatus.Failed)
            .GroupBy(p => p.OrderId).Select(g => new { OrderId = g.Key, Method = g.OrderByDescending(p => p.CreatedAt).Select(p => p.PaymentMethod).First() })
            .ToDictionaryAsync(x => x.OrderId, x => x.Method, ct);

        var days = new List<SalesDay>();
        for (var d = from; d <= to; d = d.AddDays(1))
        {
            var b = bills.Where(x => Day(x.ClosedAt!.Value) == d).ToList();
            var o = live.Where(x => Day(x.CreatedAt) == d).ToList();
            if (b.Count == 0 && o.Count == 0) continue;
            // With menu prices that include GST, the GST is inside the subtotal; otherwise it was added on top.
            var dineTaxable = b.Sum(x => (x.Subtotal ?? 0) - Math.Min(x.DiscountAmount ?? 0, x.Subtotal ?? 0) - (x.PricesIncludeTax == true ? x.TaxAmount ?? 0 : 0));
            var dineTotal = b.Sum(x => x.TotalAmount ?? 0);
            var onlineTotal = o.Sum(x => x.Total);
            var onlineTax = o.Sum(x => x.TaxAmount);
            days.Add(new SalesDay(d, b.Count, dineTaxable, b.Sum(x => x.TaxAmount ?? 0), b.Sum(x => x.ServiceChargeAmount ?? 0), dineTotal,
                o.Count, onlineTotal - onlineTax, onlineTax, onlineTotal, dineTotal + onlineTotal));
        }
        var totals = new SalesDay(to, days.Sum(x => x.DineInBills), days.Sum(x => x.DineInTaxable), days.Sum(x => x.DineInTax), days.Sum(x => x.ServiceCharge),
            days.Sum(x => x.DineInTotal), days.Sum(x => x.OnlineOrders), days.Sum(x => x.OnlineTaxable), days.Sum(x => x.OnlineTax),
            days.Sum(x => x.OnlineTotal), days.Sum(x => x.Total));
        var tax = totals.DineInTax + totals.OnlineTax;
        var cgst = Math.Round(tax / 2, 2, MidpointRounding.AwayFromZero);

        var split = billPayments.Select(p => new PaymentSplit("Dine-in", p.Method, p.Count, p.Amount))
            .Concat(live.GroupBy(x => orderMethods.GetValueOrDefault(x.Id) ?? "Not recorded")
                .Select(g => new PaymentSplit("Online", g.Key, g.Count(), g.Sum(x => x.Total))))
            .OrderBy(p => p.Channel).ThenByDescending(p => p.Amount).ToList();
        var numbered = bills.Where(x => x.BillNumber != null).OrderBy(x => x.BillNumber).Select(x => x.BillNumber).ToList();
        var cancelled = placed.Where(o => o.Status == OrderStatus.Cancelled).ToList();

        return new SalesSummary(from, to, days, totals, cgst, tax - cgst, split, numbered.FirstOrDefault(), numbered.LastOrDefault(),
            cancelled.Count, cancelled.Sum(x => x.Total));
    }
}
