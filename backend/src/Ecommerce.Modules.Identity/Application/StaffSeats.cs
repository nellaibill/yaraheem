using Ecommerce.Modules.Identity.Domain;

namespace Ecommerce.Modules.Identity.Application;

/// <summary>
/// The choices on the staff sign-in screen and the role each one needs. A cashier bills at the counter with the same
/// permissions as a waiter, so both use the Waiter role; the app only opens a different first screen for them.
/// </summary>
public static class StaffSeats
{
    public const string Owner = "Owner";
    public const string Cashier = "Cashier";
    public const string Waiter = "Waiter";
    public const string Kitchen = "Kitchen";

    public static string? RoleFor(string? seat) => seat?.Trim().ToLowerInvariant() switch
    {
        "owner" => Role.WellKnown.Admin,
        "cashier" => Role.WellKnown.Waiter,
        "waiter" => Role.WellKnown.Waiter,
        "kitchen" => Role.WellKnown.Kitchen,
        _ => null,
    };

    /// <summary>Usernames are kept lower case without spaces around them.</summary>
    public static string NormalizeUsername(string username) => username.Trim().ToLowerInvariant();
}
