using Ecommerce.Modules.Orders.Application;
using Ecommerce.Modules.Orders.Contracts;
using Ecommerce.Shared.Kernel;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;

namespace Ecommerce.Modules.Orders.Endpoints;

/// <summary>
/// Online orders on the kitchen screen. Same DineInKitchen policy (Admin or Kitchen) as the table rounds,
/// so a Kitchen-only account can cook online orders without seeing the admin order pages.
/// </summary>
public static class KitchenOrderEndpoints
{
    public static IEndpointRouteBuilder MapKitchenOrderEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/staff/kitchen/online-orders").WithTags("Kitchen").RequireAuthorization("DineInKitchen");

        group.MapGet("/", async (IKitchenOrderService service, CancellationToken cancellationToken) =>
            Results.Ok(ApiResponse<IReadOnlyList<KitchenOnlineOrderDto>>.SuccessResponse(await service.GetQueueAsync(cancellationToken))))
            .WithSummary("Accepted and cooking online orders, oldest first.");

        group.MapGet("/{id:guid}", async (Guid id, IKitchenOrderService service, CancellationToken cancellationToken) =>
            Results.Ok(ApiResponse<KitchenOnlineOrderDto>.SuccessResponse(await service.GetAsync(id, cancellationToken))))
            .WithSummary("One online order, for the kitchen ticket.");

        group.MapPost("/{id:guid}/start", async (Guid id, IKitchenOrderService service, ICurrentUser currentUser, CancellationToken cancellationToken) =>
            Results.Ok(ApiResponse<KitchenOnlineOrderDto>.SuccessResponse(await service.StartAsync(id, currentUser.UserId, cancellationToken), "Preparing.")))
            .WithSummary("Kitchen starts cooking: the order moves to Preparing.");

        group.MapPost("/{id:guid}/ready", async (Guid id, IKitchenOrderService service, ICurrentUser currentUser, CancellationToken cancellationToken) =>
            Results.Ok(ApiResponse<KitchenOnlineOrderDto>.SuccessResponse(await service.MarkReadyAsync(id, currentUser.UserId, cancellationToken), "Ready for the rider.")))
            .WithSummary("Food is ready: the owner sees 'Ready for the rider'.");

        return app;
    }
}
