using Ecommerce.Modules.DineIn.Application;
using Ecommerce.Modules.DineIn.Domain;
using Ecommerce.Modules.Inventory.Application;
using Xunit;

namespace Ecommerce.Tests;

public class TableCloseAndStockMessageTests
{
    private static DineInRound Round(DineInRoundStatus status, params bool[] comped)
    {
        var round = new DineInRound { TableSessionId = Guid.NewGuid(), RoundNumber = 1, Status = status };
        foreach (var isComped in comped)
        {
            round.Items.Add(new DineInRoundItem { DineInRoundId = round.Id, ProductId = Guid.NewGuid(), ProductName = "Chicken Biryani", Quantity = 1, UnitPrice = 250, IsComped = isComped });
        }
        return round;
    }

    private static TableSession Session(params DineInRound[] rounds)
    {
        var session = new TableSession { TableId = Guid.NewGuid(), OpenedByUserId = Guid.NewGuid(), GuestCount = 2 };
        foreach (var round in rounds) session.Rounds.Add(round);
        return session;
    }

    [Fact]
    public void ATableWithNothingOrderedHasNothingToBill() =>
        Assert.False(TableSessionService.HasAnythingToBill(Session()));

    [Fact]
    public void ATableWhoseRoundsWereAllCancelledHasNothingToBill() =>
        Assert.False(TableSessionService.HasAnythingToBill(Session(Round(DineInRoundStatus.Cancelled, false))));

    [Fact]
    public void ServedFoodIsBilled() =>
        Assert.True(TableSessionService.HasAnythingToBill(Session(Round(DineInRoundStatus.Cancelled, false), Round(DineInRoundStatus.Served, false))));

    [Fact]
    public void FoodGivenFreeStillGoesOnABill() =>
        Assert.True(TableSessionService.HasAnythingToBill(Session(Round(DineInRoundStatus.Served, true))));

    [Fact]
    public void TheStockMessageNamesTheDishesAndWhatIsLeft() =>
        Assert.Equal(
            "Not enough left: Chicken Biryani (2 left, 3 asked for); Mutton Biryani (none left).",
            StockShortage.Describe([new("Chicken Biryani", 3, 2), new("Mutton Biryani", 1, 0)]));
}
