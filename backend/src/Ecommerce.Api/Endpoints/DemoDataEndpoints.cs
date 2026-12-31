using Ecommerce.Api.Infrastructure;
using Ecommerce.Modules.Catalog.Infrastructure;
using Ecommerce.Modules.Delivery.Infrastructure;
using Ecommerce.Modules.DineIn.Infrastructure;
using Ecommerce.Modules.DineIn.Options;
using Ecommerce.Modules.Identity.Infrastructure;
using Ecommerce.Modules.Inventory.Application;
using Ecommerce.Modules.Orders.Infrastructure;
using Ecommerce.Modules.Payments.Infrastructure;
using Ecommerce.Shared.Kernel;
using Microsoft.Extensions.Options;

namespace Ecommerce.Api.Endpoints;

// Spans Orders, Payments, Delivery, DineIn, Identity, Catalog, and Inventory — none of which
// reference each other — so this composition-root endpoint orchestrates the reset, same
// reasoning as PaymentOrderEndpoints/DineInPaymentEndpoints.
public static class DemoDataEndpoints
{
    /// <summary>The demo sign-in, the same for every role: the sign-in page shows it as a hint on demo installs.</summary>
    public sealed record DemoLoginDto(string Username, string Password);

    // Made by IdentitySeeder on demo and development installs: one account per role, all with this username.
    private static readonly DemoLoginDto DemoLogin = new(IdentitySeeder.DemoStaffUsername, IdentitySeeder.DemoStaffPassword);

    public static IEndpointRouteBuilder MapDemoDataEndpoints(this IEndpointRouteBuilder app)
    {
        // Mapped only when demo data is on (see Program.cs): a restaurant's own install answers 404 here, so its
        // sign-in page shows no demo hint.
        app.MapGet("/api/demo/logins", () =>
            Results.Ok(ApiResponse<DemoLoginDto>.SuccessResponse(DemoLogin)))
        .WithTags("Demo")
        .AllowAnonymous()
        .WithSummary("Demo installs only: the demo username and password, shown as a hint on the sign-in page.");

        app.MapPost("/api/admin/demo/reset", async (
            OrdersDbContext ordersDb,
            PaymentsDbContext paymentsDb,
            DeliveryDbContext deliveryDb,
            DineInDbContext dineInDb,
            IdentityDbContext identityDb,
            CatalogDbContext catalogDb,
            IInventoryService inventoryService,
            IOptions<DineInBillingOptions> billingOptions,
            CancellationToken cancellationToken) =>
        {
            await DemoDataSeeder.ResetAsync(ordersDb, paymentsDb, deliveryDb, dineInDb, identityDb, catalogDb, inventoryService, billingOptions, cancellationToken);
            return Results.Ok(ApiResponse<object?>.SuccessResponse(null, "Demo data reset."));
        })
        .WithTags("Demo")
        .RequireAuthorization("AdminOnly")
        .WithSummary("Wipe orders, payments, delivery assignments, and dine-in sessions, then reseed a small curated demo dataset. Destructive — admin only.");

        return app;
    }
}
