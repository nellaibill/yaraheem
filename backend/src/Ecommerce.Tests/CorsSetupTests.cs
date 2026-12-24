using Ecommerce.Shared.Infrastructure.Extensions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting.Internal;
using Xunit;

namespace Ecommerce.Tests;

public class CorsSetupTests
{
    private static void Start(string environment, params (string Key, string Value)[] settings)
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(settings.ToDictionary(s => s.Key, s => (string?)s.Value))
            .Build();
        new ServiceCollection().AddSharedCors(config, new HostingEnvironment { EnvironmentName = environment });
    }

    [Fact]
    public void AnInstalledCopyStartsWithoutHttpsOrigins() =>
        Start("Production", ("Cors:SameOriginOnly", "true"), ("Cors:AllowedOrigins:0", "http://localhost:5173"));

    [Fact]
    public void AServerForOnlineOrdersStillNeedsHttpsOrigins() =>
        Assert.Throws<InvalidOperationException>(() => Start("Production", ("Cors:AllowedOrigins:0", "http://localhost:5173")));
}
