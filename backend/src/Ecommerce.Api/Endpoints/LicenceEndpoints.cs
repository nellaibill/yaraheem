using AllBiz.Licensing;
using Ecommerce.Modules.Identity.Infrastructure;
using Ecommerce.Shared.Infrastructure.Licensing;
using Ecommerce.Shared.Kernel;
using Ecommerce.Shared.Kernel.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace Ecommerce.Api.Endpoints;

public sealed record InstallLicenceRequest(string Text);

/// <summary>Settings → Licence: what this installation may use, and adding a licence file.</summary>
public static class LicenceEndpoints
{
    public static IEndpointRouteBuilder MapLicenceEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/licence").WithTags("Licence");

        // The restaurant's own people: the screens hide what the plan doesn't include and show the warning banner.
        group.MapGet("/", async (HttpContext http, LicenceService licence, IdentityDbContext identity, CancellationToken cancellationToken) =>
        {
            if (!RestaurantLicensing.IsStaff(http.User)) throw new ForbiddenException();
            return Results.Ok(ApiResponse<LicenceSummary>.SuccessResponse(await SummaryAsync(licence, identity, cancellationToken)));
        }).RequireAuthorization();

        group.MapPost("/", async (InstallLicenceRequest request, LicenceService licence, IdentityDbContext identity, CancellationToken cancellationToken) =>
        {
            try { licence.Install(request.Text ?? ""); }
            catch (LicenceFileException e) { throw new DomainValidationException(new Dictionary<string, string[]> { ["text"] = [e.Message] }); }
            return Results.Ok(ApiResponse<LicenceSummary>.SuccessResponse(await SummaryAsync(licence, identity, cancellationToken), "Licence added."));
        }).RequireAuthorization("AdminOnly");

        return app;
    }

    private static async Task<LicenceSummary> SummaryAsync(LicenceService licence, IdentityDbContext identity, CancellationToken cancellationToken) =>
        LicenceSummary.From(licence,
            loginsUsed: await identity.Users.CountAsync(
                u => u.IsActive && u.UserRoles.Any(ur => RestaurantLicensing.StaffRoles.Contains(ur.Role.Name)), cancellationToken));
}
