using Ecommerce.Modules.Orders.Application;
using Ecommerce.Shared.Kernel;
using Xunit;

namespace Ecommerce.Tests;

public class OrderNumberTests
{
    [Theory]
    [InlineData("2026-12-24T18:29:00Z", "ORD-20261224-")] // 11:59 pm in India
    [InlineData("2026-12-24T18:30:00Z", "ORD-20261225-")] // midnight in India, still the 24th in UTC
    [InlineData("2026-12-24T20:00:00Z", "ORD-20261225-")] // 1:30 am in India
    [InlineData("2026-12-25T09:00:00+05:30", "ORD-20261225-")]
    public void OrdersAreNumberedByTheIndiaDate(string at, string prefix) =>
        Assert.Equal(prefix, OrderService.OrderNumberPrefix(DateTimeOffset.Parse(at)));

    [Fact]
    public void IndiaTodayFollowsIndiaTimeNotTheServerClock() =>
        Assert.Equal(DateOnly.FromDateTime(DateTimeOffset.UtcNow.AddHours(5.5).UtcDateTime), IndiaTime.Today);
}
