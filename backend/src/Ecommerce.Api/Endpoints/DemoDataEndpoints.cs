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
    /// <summary>One demo sign-in: who it is for, and the account the seeders made for it.</summary>
    public sealed record DemoLoginDto(string Label, string Role, string Email, string Password);

    // Made by IdentitySeeder and DineInSeeder on demo and development installs, all with the same known password.
    private static readonly DemoLoginDto[] DemoLogins =
    [
        new("Owner", "Admin", IdentitySeeder.DemoAdminEmail, IdentitySeeder.DemoPassword),
        new("Cashier / Waiter", "Waiter", "waiter1@ecommerce.local", IdentitySeeder.DemoPassword),
        new("Kitchen", "Kitchen", "kitchen1@ecommerce.local", IdentitySeeder.DemoPassword),
    ];

    public static IEndpointRouteBuilder MapDemoDataEndpoints(this IEndpointRouteBuilder app)
    {
        // Mapped only when demo data is on (see Program.cs): a restaurant's own install answers 404 here, so its
        // sign-in page shows no demo buttons.
        app.MapGet("/api/demo/logins", () =>
            Results.Ok(ApiResponse<IReadOnlyList<DemoLoginDto>>.SuccessResponse(DemoLogins)))
        .WithTags("Demo")
        .AllowAnonymous()
        .WithSummary("Demo installs only: the demo sign-ins, for the one-tap buttons on the sign-in page.");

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
