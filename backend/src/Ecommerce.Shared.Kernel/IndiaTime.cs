namespace Ecommerce.Shared.Kernel;

/// <summary>
/// India Standard Time (UTC+5:30, no daylight saving). The restaurant's day, its order numbers and its financial year
/// follow it whatever clock the server runs on: a server on UTC would otherwise give an order placed at 1 am the
/// date of the day before.
/// </summary>
public static class IndiaTime
{
    public static readonly TimeSpan Offset = TimeSpan.FromHours(5.5);

    public static DateTimeOffset Now => DateTimeOffset.UtcNow.ToOffset(Offset);

    public static DateOnly Today => DateOf(DateTimeOffset.UtcNow);

    public static DateOnly DateOf(DateTimeOffset at) => DateOnly.FromDateTime(at.ToOffset(Offset).DateTime);
}
