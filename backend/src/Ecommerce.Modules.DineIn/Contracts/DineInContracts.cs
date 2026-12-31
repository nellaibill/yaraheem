using Ecommerce.Modules.DineIn.Domain;

namespace Ecommerce.Modules.DineIn.Contracts;

public sealed record DiningTableDto(
    Guid Id,
    string Label,
    int Capacity,
    DiningTableStatus Status,
    Guid? ActiveSessionId,
    decimal? RunningTotal);

public sealed record CreateDiningTableRequest(string Label, int Capacity);

public sealed record UpdateDiningTableRequest(string Label, int Capacity, DiningTableStatus Status);

public sealed record OpenTableSessionRequest(int GuestCount);

public sealed record FireRoundItemRequest(Guid ProductId, int Quantity);

public sealed record FireRoundRequest(List<FireRoundItemRequest> Items);

/// <summary>A counter or takeaway sale in one step: the dishes go to the kitchen, the payment is taken and the bill is
/// made. No table. PaymentMethod is Cash, UPI or Card.</summary>
public sealed record QuickBillRequest(List<FireRoundItemRequest> Items, string PaymentMethod);

/// <summary>The rates a bill is worked out with (GST actually charged, whether menu prices include it, service charge,
/// round off), so a screen can show the exact total before the bill is saved.</summary>
public sealed record DineInBillingRatesDto(decimal TaxRatePercent, bool PricesIncludeTax, decimal ServiceChargePercent, bool RoundOffTotal);

public sealed record DineInRoundItemDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    int Quantity,
    decimal UnitPrice,
    decimal LineTotal,
    bool IsComped,
    string? CompReason,
    string? CategoryName = null);

public sealed record CompRoundItemRequest(string Reason);

public sealed record ApplySessionDiscountRequest(decimal Amount, string Reason);

public sealed record DineInRoundDto(
    Guid Id,
    int RoundNumber,
    DineInRoundStatus Status,
    DateTimeOffset FiredAt,
    List<DineInRoundItemDto> Items,
    decimal RoundTotal);

public sealed record DineInRoundPrintDto(string TableLabel, DineInRoundDto Round, int? TokenNumber = null);

public sealed record DineInPaymentDto(
    Guid Id,
    Guid TableSessionId,
    string Label,
    decimal Amount,
    string Method,
    DineInPaymentStatus Status,
    string? RazorpayOrderId,
    DateTimeOffset? PaidAt);

public sealed record CreateDineInPaymentRequest(decimal Amount, string Method, string? Label);

public sealed record CreateDineInPaymentResponse(DineInPaymentDto Payment, string? RazorpayKeyId, long? RazorpayAmountInPaise);

public sealed record VerifyDineInPaymentRequest(string RazorpayPaymentId, string RazorpaySignature);

public sealed record KitchenRoundDto(
    Guid Id,
    Guid SessionId,
    string TableLabel,
    int RoundNumber,
    DineInRoundStatus Status,
    DateTimeOffset FiredAt,
    List<DineInRoundItemDto> Items);

public sealed record TableSessionDto(
    Guid Id,
    Guid TableId,
    string TableLabel,
    Guid OpenedByUserId,
    int GuestCount,
    TableSessionStatus Status,
    DateTimeOffset OpenedAt,
    DateTimeOffset? ClosedAt,
    string? PaymentMethod,
    List<DineInRoundDto> Rounds,
    List<DineInPaymentDto> Payments,
    decimal Subtotal,
    decimal DiscountAmount,
    string? DiscountReason,
    decimal TaxRatePercent,
    decimal TaxAmount,
    decimal ServiceChargePercent,
    decimal ServiceChargeAmount,
    decimal Total,
    string? BillNumber = null,
    string? Gstin = null,
    string? FssaiLicenseNumber = null,
    // Restaurant GST is charged within the state: half CGST, half SGST.
    decimal CgstAmount = 0,
    decimal SgstAmount = 0,
    string? SacCode = null,
    bool CompositionScheme = false,
    // Value before GST (after discount); with prices that include GST it is less than the subtotal.
    decimal TaxableAmount = 0,
    decimal RoundOffAmount = 0,
    bool PricesIncludeTax = false,
    int? TokenNumber = null,
    string? BilledByName = null);
