using Ecommerce.Modules.Identity.Domain;
using Ecommerce.Modules.Identity.Infrastructure;
using Ecommerce.Shared.Infrastructure.Push;
using Ecommerce.Shared.Kernel;
using Ecommerce.Shared.Kernel.Exceptions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;

namespace Ecommerce.Modules.Identity.Endpoints;

public sealed record PushConfigDto(bool PushEnabled);

public sealed record PushDeviceRequest(string Token, string? Platform);

/// <summary>
/// The customer app signs its phone up for order notifications after sign-in, and off again at logout.
/// One phone belongs to whoever signed in on it last.
/// </summary>
public static class PushDeviceEndpoints
{
    public static IEndpointRouteBuilder MapPushDeviceEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/notifications").WithTags("Notifications");

        group.MapGet("/config", (IPushSender pushSender) =>
            Results.Ok(ApiResponse<PushConfigDto>.SuccessResponse(new PushConfigDto(pushSender.IsConfigured))))
            .WithSummary("Whether this server sends app notifications (a Firebase service account is set up).");

        group.MapPost("/devices", async (PushDeviceRequest request, ICurrentUser currentUser, IdentityDbContext db, CancellationToken cancellationToken) =>
        {
            var token = request.Token?.Trim() ?? "";
            if (token.Length is < 20 or > 512)
                throw new DomainValidationException(new Dictionary<string, string[]> { ["token"] = ["Invalid device token."] });
            var userId = currentUser.UserId ?? throw new UnauthorizedAppException();

            var device = await db.PushDevices.FirstOrDefaultAsync(d => d.Token == token, cancellationToken);
            if (device is null)
            {
                db.PushDevices.Add(new PushDevice { UserId = userId, Token = token, Platform = Platform(request.Platform) });
            }
            else
            {
                device.UserId = userId;
                device.Platform = Platform(request.Platform);
                device.LastSeenAt = DateTimeOffset.UtcNow;
            }
            await db.SaveChangesAsync(cancellationToken);
            return Results.Ok(ApiResponse<object>.SuccessResponse(new { }, "Notifications on."));
        })
        .RequireAuthorization()
        .WithSummary("Sign this phone up for the signed-in customer's order notifications.");

        group.MapPost("/devices/remove", async (PushDeviceRequest request, ICurrentUser currentUser, IdentityDbContext db, CancellationToken cancellationToken) =>
        {
            var userId = currentUser.UserId;
            var token = request.Token?.Trim() ?? "";
            await db.PushDevices.Where(d => d.Token == token && d.UserId == userId).ExecuteDeleteAsync(cancellationToken);
            return Results.Ok(ApiResponse<object>.SuccessResponse(new { }, "Notifications off."));
        })
        .RequireAuthorization()
        .WithSummary("Stop order notifications on this phone (logout).");

        return app;
    }

    private static string Platform(string? platform) => platform?.Trim().ToLowerInvariant() switch
    {
        "ios" => "ios",
        _ => "android",
    };
}
