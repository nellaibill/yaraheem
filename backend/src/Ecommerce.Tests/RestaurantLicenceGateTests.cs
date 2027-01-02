using System.Security.Claims;
using System.Security.Cryptography;
using AllBiz.Licensing;
using AllBiz.Licensing.Web;
using Ecommerce.Shared.Infrastructure.Licensing;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace Ecommerce.Tests;

/// <summary>The restaurant's plan rules at the API's door: waiter and kitchen screens, online orders, read-only.</summary>
public class RestaurantLicenceGateTests : IDisposable
{
    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.Today);
    private readonly ECDsa key = ECDsa.Create(ECCurve.NamedCurves.nistP256);
    private readonly string folder = Path.Combine(Path.GetTempPath(), "restaurant-licence-" + Guid.NewGuid().ToString("N"));
    private readonly LicenceService licence;

    public RestaurantLicenceGateTests() =>
        licence = new LicenceService(new LicenceOptions { Edition = Editions.Restaurant, Folder = folder },
            new LicenceTrust("test", key.ExportSubjectPublicKeyInfoPem()));

    public void Dispose()
    {
        key.Dispose();
        if (Directory.Exists(folder)) Directory.Delete(folder, recursive: true);
    }

    private void Install(LicenceTier tier, DateOnly? expires = null) =>
        licence.Install(LicenceFile.Create(new LicenceData
        {
            Id = "TEST-" + tier, Customer = "Test Restaurant", Edition = Editions.Restaurant, Tier = tier,
            Plan = expires is null ? LicencePlanKinds.OneTime : LicencePlanKinds.Yearly,
            Limits = LicencePlans.DefaultLimits(Editions.Restaurant, tier),
            Issued = Today.AddDays(-400), Expires = expires, Machine = MachineCode.AnyMachine,
        }, key, "test"));

    /// <summary>Runs one request through the gate: null when it reaches the endpoint, else the refusal's text.</summary>
    private async Task<string?> SendAsync(string method, string path, string? role, string device = "till-1")
    {
        var ctx = new DefaultHttpContext();
        ctx.Request.Method = method;
        ctx.Request.Path = path;
        ctx.Request.Headers[LicenceGate.DeviceHeader] = device;
        ctx.Response.Body = new MemoryStream();
        if (role is not null)
            ctx.User = new ClaimsPrincipal(new ClaimsIdentity(
                [new Claim("sub", Guid.NewGuid().ToString()), new Claim(ClaimTypes.Role, role)], "test"));
        var reached = false;
        await new LicenceGate(_ => { reached = true; return Task.CompletedTask; }, licence, RestaurantLicensing.Routes).InvokeAsync(ctx);
        if (reached) return null;
        Assert.Equal(StatusCodes.Status403Forbidden, ctx.Response.StatusCode);
        ctx.Response.Body.Position = 0;
        return await new StreamReader(ctx.Response.Body).ReadToEndAsync();
    }

    [Fact]
    public async Task Silver_bills_tables_under_the_owners_login_but_not_on_waiter_or_kitchen_screens()
    {
        Install(LicenceTier.Silver);
        Assert.Null(await SendAsync("GET", "/api/staff/dinein/tables", "Admin"));
        Assert.Null(await SendAsync("POST", "/api/staff/dinein/sessions/1/rounds", "Admin"));
        Assert.Contains("Waiter screen on phones and tablets: this needs the Gold plan, and you are on Silver. Call 94868 77453",
            await SendAsync("GET", "/api/staff/dinein/tables", "Waiter"));
        Assert.Contains("Kitchen display", await SendAsync("GET", "/api/staff/dinein/kitchen/rounds", "Kitchen"));
        Assert.Contains("Kitchen display", await SendAsync("GET", "/api/staff/kitchen/online-orders", "Kitchen"));
        Assert.Contains("Coupons", await SendAsync("GET", "/api/admin/coupons", "Admin"));
        Assert.Contains("Activity log", await SendAsync("GET", "/api/admin/audit-logs", "Admin"));
        // Menu, settings and the sales report are in every plan.
        Assert.Null(await SendAsync("GET", "/api/products", null));
        Assert.Null(await SendAsync("GET", "/api/admin/reports/sales-summary", "Admin"));
    }

    [Fact]
    public async Task Gold_adds_waiters_and_the_kitchen_and_platinum_adds_online_orders()
    {
        Install(LicenceTier.Gold);
        Assert.Null(await SendAsync("GET", "/api/staff/dinein/tables", "Waiter"));
        Assert.Null(await SendAsync("POST", "/api/staff/dinein/kitchen/rounds/1/advance", "Kitchen"));
        // The kitchen screen lists online orders (none without the website) but cooks them only on Platinum.
        Assert.Null(await SendAsync("GET", "/api/staff/kitchen/online-orders", "Kitchen"));
        Assert.Contains("needs the Platinum plan", await SendAsync("POST", "/api/staff/kitchen/online-orders/1/start", "Kitchen"));
        Assert.Contains("needs the Platinum plan", await SendAsync("POST", "/api/cart/items", "Customer"));
        Assert.Contains("needs the Platinum plan", await SendAsync("POST", "/api/orders/checkout", "Customer"));
        Assert.Contains("Catering", await SendAsync("POST", "/api/catering/inquiries", null));
        Assert.Contains("needs the Platinum plan", await SendAsync("POST", "/api/admin/delivery-partners", "Admin"));
        // The dashboard's lists of online orders still open (empty without the website).
        Assert.Null(await SendAsync("GET", "/api/admin/orders", "Admin"));

        Install(LicenceTier.Platinum);
        Assert.Null(await SendAsync("POST", "/api/cart/items", "Customer"));
        Assert.Null(await SendAsync("POST", "/api/catering/inquiries", null));
        Assert.Null(await SendAsync("POST", "/api/staff/kitchen/online-orders/1/ready", "Kitchen"));
    }

    [Fact]
    public async Task After_the_grace_period_bills_open_but_nothing_new_is_saved()
    {
        Install(LicenceTier.Gold, expires: Today.AddDays(-40));
        Assert.Null(await SendAsync("GET", "/api/staff/dinein/tables", "Admin"));
        Assert.Null(await SendAsync("GET", "/api/admin/reports/sales-summary", "Admin"));
        Assert.Contains("grace period is over", await SendAsync("POST", "/api/staff/dinein/sessions/1/rounds", "Admin"));
        // Signing in, adding the renewed licence and money already taken online still go through.
        Assert.Null(await SendAsync("POST", "/api/auth/login", null));
        Assert.Null(await SendAsync("POST", "/api/licence", "Admin"));
        Assert.Null(await SendAsync("POST", "/api/payments/webhook", null));
    }

    [Fact]
    public async Task Only_the_restaurants_own_people_count_as_devices()
    {
        Install(LicenceTier.Silver);
        var before = licence.DevicesInUse;
        await SendAsync("GET", "/api/products", "Customer", device: "customer-phone");
        Assert.Equal(before, licence.DevicesInUse);
        await SendAsync("GET", "/api/staff/dinein/tables", "Admin", device: "billing-pc");
        Assert.Equal(before + 1, licence.DevicesInUse);

        Assert.True(RestaurantLicensing.IsStaff(["Customer", "Waiter"]));
        Assert.False(RestaurantLicensing.IsStaff(["Customer"]));
        Assert.Equal(3, LicencePlans.DefaultLimits(Editions.Restaurant, LicenceTier.Silver).Logins);
    }
}
