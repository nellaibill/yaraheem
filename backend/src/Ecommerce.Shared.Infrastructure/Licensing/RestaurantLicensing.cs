using System.Security.Claims;
using AllBiz.Licensing;
using AllBiz.Licensing.Web;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using K = AllBiz.Licensing.LicencePlans.Keys;

namespace Ecommerce.Shared.Infrastructure.Licensing;

/// <summary>The restaurant's licence: Silver / Gold / Platinum from the pricing plan, section 5.</summary>
public static class RestaurantLicensing
{
    /// <summary>Logins and devices count the restaurant's own people; website customers never do.</summary>
    public static readonly string[] StaffRoles = ["Admin", "Waiter", "Kitchen", "DeliveryPartner"];

    public static bool IsStaff(IEnumerable<string> roles) => roles.Any(r => StaffRoles.Contains(r, StringComparer.OrdinalIgnoreCase));

    public static bool IsStaff(ClaimsPrincipal user) => StaffRoles.Any(user.IsInRole);

    /// <summary>
    /// The licence file lives in App_Data (Licence:Folder to move it). Development and demo installs (Demo:SeedData,
    /// on by default in Development) run without one, with everything on, so the local demo needs nothing.
    /// </summary>
    public static IServiceCollection AddLicensing(this IServiceCollection services, IConfiguration config, IHostEnvironment env)
    {
        var folder = config["Licence:Folder"] is { Length: > 0 } f
            ? Path.GetFullPath(f, env.ContentRootPath)
            : Path.Combine(env.ContentRootPath, "App_Data");
        services.AddSingleton(new LicenceOptions
        {
            Edition = Editions.Restaurant,
            Folder = folder,
            DevelopmentMode = env.IsDevelopment() || env.IsEnvironment("Testing") || config.GetValue("Demo:SeedData", false),
        });
        services.AddSingleton(LicenceTrust.Production);
        services.AddSingleton(sp => new LicenceService(sp.GetRequiredService<LicenceOptions>(), sp.GetRequiredService<LicenceTrust>()));
        services.AddSingleton(Routes);
        return services;
    }

    /// <summary>
    /// Screens whose routes need a plan. Table billing, KOT and the bill stay in every plan: on Silver the billing PC
    /// runs the tables under the owner's login, and a waiter's own login needs Gold. Lists that the dashboard and reports
    /// read (online orders, delivery partners, catering enquiries) stay readable; only new ones are refused.
    /// </summary>
    public static readonly LicenceRouteTable Routes = new()
    {
        AlwaysAllowed =
        [
            "/api/auth", "/api/licence",
            // Money already taken online must still be recorded, whatever the licence.
            "/api/payments/webhook", "/api/payments/orders/razorpay/webhook",
        ],
        Routes =
        [
            new("/api/staff/dinein/kitchen", K.KitchenDisplay),
            // Online orders on the kitchen screen: the screen needs Gold; cooking online orders needs online ordering.
            new("/api/staff/kitchen", K.KitchenDisplay),
            new("/api/staff/kitchen/online-orders", K.OnlineOrders, writesOnly: true),
            new("/api/staff/dinein", K.WaiterScreen, when: ctx => !ctx.User.IsInRole("Admin")),
            new("/api/admin/coupons", K.Coupons),
            new("/api/coupons", K.Coupons),
            new("/api/admin/audit-logs", K.ActivityLog),
            new("/api/cart", K.OnlineOrders),
            new("/api/orders", K.OnlineOrders),
            new("/api/payments/orders", K.OnlineOrders),
            new("/api/delivery", K.OnlineOrders),
            new("/api/admin/orders", K.OnlineOrders, writesOnly: true),
            new("/api/admin/delivery-partners", K.OnlineOrders, writesOnly: true),
            new("/api/catering", K.Catering),
            new("/api/admin/catering-inquiries", K.Catering, writesOnly: true),
        ],
        CountsAsDevice = IsStaff,
    };
}
