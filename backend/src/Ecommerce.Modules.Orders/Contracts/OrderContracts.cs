using Ecommerce.Modules.Orders.Domain;
using Ecommerce.Modules.Payments.Domain;

namespace Ecommerce.Modules.Orders.Contracts;

public sealed record ShippingAddressRequest(
    string FullName,
    string PhoneNumber,
    string AddressLine1,
    string? AddressLine2,
    string City,
    string State,
    string PostalCode,
    string Country);

public sealed record AddressDto(
    string FullName,
    string PhoneNumber,
    string AddressLine1,
    string? AddressLine2,
    string City,
    string State,
    string PostalCode,
    string Country);

public sealed record OrderItemDto(Guid Id, Guid ProductId, Guid? ProductVariantId, string ProductName, int Quantity, decimal UnitPrice, decimal LineTotal);

public sealed record OrderStatusHistoryDto(OrderStatus? PreviousStatus, OrderStatus NewStatus, string? Notes, DateTimeOffset ChangedAt);

public sealed record OrderDto(
    Guid Id,
    string OrderNumber,
    Guid UserId,
    OrderStatus Status,
    decimal Subtotal,
    decimal DeliveryFee,
    decimal DiscountAmount,
    string? CouponCode,
    decimal Total,
    AddressDto ShippingAddress,
    IReadOnlyList<OrderItemDto> Items,
    IReadOnlyList<OrderStatusHistoryDto> StatusHistory,
    DateTimeOffset CreatedAt,
    string? PaymentMethod,
    decimal TaxRatePercent = 0,
    decimal TaxAmount = 0,
    // The restaurant's registration, printed on the invoice. Restaurant GST is within the state: half CGST, half SGST.
    string? Gstin = null,
    string? FssaiLicenseNumber = null,
    string? SacCode = null,
    bool CompositionScheme = false,
    // Set when the kitchen marked the food ready; the owner then sends it with a rider.
    DateTimeOffset? KitchenReadyAt = null);

public sealed record CustomerSummaryDto(
    Guid Id,
    string Email,
    string FirstName,
    string LastName,
    string? PhoneNumber,
    DateTimeOffset CreatedAt,
    int OrderCount,
    decimal TotalSpent,
    DateTimeOffset? LastOrderAt);

public sealed record CheckoutRequest(string PaymentMethod, ShippingAddressRequest ShippingAddress, string? CouponCode = null);

public sealed record CheckoutResponse(Guid OrderId, string OrderNumber, PaymentStatus PaymentStatus, string TransactionReference, string? RazorpayKeyId = null);

public sealed record UpdateOrderStatusRequest(OrderStatus Status, string? Notes);

/// <summary>An accepted online order as the kitchen sees it: what to cook, for whom, since when.</summary>
public sealed record KitchenOnlineOrderDto(
    Guid Id,
    string OrderNumber,
    OrderStatus Status,
    string CustomerName,
    DateTimeOffset PlacedAt,
    DateTimeOffset? KitchenReadyAt,
    IReadOnlyList<KitchenOnlineOrderItemDto> Items);

public sealed record KitchenOnlineOrderItemDto(Guid Id, string ProductName, int Quantity);

public sealed record AdminOrderQuery(
    OrderStatus? Status,
    string? OrderNumber,
    string? CustomerEmail,
    DateTimeOffset? FromDate,
    DateTimeOffset? ToDate,
    int Page = 1,
    int PageSize = 20);

public sealed record OrderTrackingEventDto(OrderStatus Status, DateTimeOffset Timestamp);

public sealed record OrderTrackingResponse(string OrderNumber, OrderStatus Status, DateTimeOffset UpdatedAt, IReadOnlyList<OrderTrackingEventDto> Timeline);
