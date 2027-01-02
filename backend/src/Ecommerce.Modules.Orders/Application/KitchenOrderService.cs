using Ecommerce.Modules.Audit.Application;
using Ecommerce.Modules.Orders.Contracts;
using Ecommerce.Modules.Orders.Domain;
using Ecommerce.Modules.Orders.Infrastructure;
using Ecommerce.Shared.Kernel.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace Ecommerce.Modules.Orders.Application;

/// <summary>Online orders on the kitchen screen: accepted orders to cook, Start (Preparing) and Ready.</summary>
public interface IKitchenOrderService
{
    Task<IReadOnlyList<KitchenOnlineOrderDto>> GetQueueAsync(CancellationToken cancellationToken);
    Task<KitchenOnlineOrderDto> GetAsync(Guid orderId, CancellationToken cancellationToken);
    Task<KitchenOnlineOrderDto> StartAsync(Guid orderId, Guid? userId, CancellationToken cancellationToken);
    Task<KitchenOnlineOrderDto> MarkReadyAsync(Guid orderId, Guid? userId, CancellationToken cancellationToken);
}

public sealed class KitchenOrderService(OrdersDbContext db, IOrderService orders, IAuditLogService auditLog) : IKitchenOrderService
{
    private const int QueueLimit = 100;

    /// <summary>Orders older than this are not cooked any more (left open by mistake): they stay off the kitchen screen.</summary>
    private static readonly TimeSpan QueueWindow = TimeSpan.FromHours(24);

    public async Task<IReadOnlyList<KitchenOnlineOrderDto>> GetQueueAsync(CancellationToken cancellationToken)
    {
        // Accepted (Confirmed) and cooking (Processing) orders; a ready one stays until the rider picks it up.
        var since = DateTimeOffset.UtcNow - QueueWindow;
        var queue = await db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.ShippingAddress)
            .Where(o => o.Status == OrderStatus.Confirmed || o.Status == OrderStatus.Processing)
            .Where(o => o.CreatedAt >= since)
            .OrderBy(o => o.CreatedAt)
            .Take(QueueLimit)
            .ToListAsync(cancellationToken);
        return queue.Select(ToDto).ToList();
    }

    public async Task<KitchenOnlineOrderDto> GetAsync(Guid orderId, CancellationToken cancellationToken) =>
        ToDto(await LoadAsync(orderId, tracked: false, cancellationToken));

    public async Task<KitchenOnlineOrderDto> StartAsync(Guid orderId, Guid? userId, CancellationToken cancellationToken)
    {
        var order = await LoadAsync(orderId, tracked: false, cancellationToken);
        if (order.Status == OrderStatus.Processing) return ToDto(order);
        if (order.Status != OrderStatus.Confirmed)
            throw new ConflictException("This order is not waiting for the kitchen. The owner must accept it first.");

        // Through the normal status change, so the customer sees "Preparing" and gets the usual message.
        await orders.UpdateStatusAsync(orderId, new UpdateOrderStatusRequest(OrderStatus.Processing, "Kitchen started preparing"), userId, cancellationToken);
        return await GetAsync(orderId, cancellationToken);
    }

    public async Task<KitchenOnlineOrderDto> MarkReadyAsync(Guid orderId, Guid? userId, CancellationToken cancellationToken)
    {
        var order = await LoadAsync(orderId, tracked: true, cancellationToken);
        if (order.Status == OrderStatus.Confirmed)
        {
            await orders.UpdateStatusAsync(orderId, new UpdateOrderStatusRequest(OrderStatus.Processing, "Kitchen started preparing"), userId, cancellationToken);
            order = await LoadAsync(orderId, tracked: true, cancellationToken);
        }

        if (order.Status != OrderStatus.Processing)
            throw new ConflictException("This order is no longer with the kitchen.");

        if (order.KitchenReadyAt is null)
        {
            order.KitchenReadyAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync(cancellationToken);
            await auditLog.LogAsync("Order.KitchenReady", "Order", order.Id.ToString(), $"#{order.OrderNumber} ready for the rider", cancellationToken);
        }

        return ToDto(order);
    }

    private async Task<Order> LoadAsync(Guid orderId, bool tracked, CancellationToken cancellationToken)
    {
        var query = db.Orders.Include(o => o.Items).Include(o => o.ShippingAddress).AsQueryable();
        if (!tracked) query = query.AsNoTracking();
        return await query.FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken) ?? throw new NotFoundException("Order", orderId);
    }

    private static KitchenOnlineOrderDto ToDto(Order o) => new(
        o.Id,
        o.OrderNumber,
        o.Status,
        o.ShippingAddress.FullName,
        o.CreatedAt,
        o.KitchenReadyAt,
        o.Items.OrderBy(i => i.ProductName).Select(i => new KitchenOnlineOrderItemDto(i.Id, i.ProductName, i.Quantity)).ToList());
}
