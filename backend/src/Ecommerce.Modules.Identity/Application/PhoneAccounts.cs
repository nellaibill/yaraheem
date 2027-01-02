namespace Ecommerce.Modules.Identity.Application;

/// <summary>
/// Customers sign in with their mobile number and an OTP, never a password. Each number has one account
/// with a reserved email address that password sign-in and registration refuse, so only a correct OTP
/// for that number opens it.
/// </summary>
public static class PhoneAccounts
{
    private const string Domain = "phone.customer.local";

    // Accounts the customer site's old sign-in bridge made, with a password worked out from the number.
    // Still reserved, so that password no longer works; moved to the new address at the next OTP sign-in.
    private const string LegacyDomain = "yaraheem.local";

    public static string EmailFor(string phoneNumber) => $"guest-{phoneNumber}@{Domain}";

    public static string LegacyEmailFor(string phoneNumber) => $"guest-{phoneNumber}@{LegacyDomain}";

    public static bool IsReserved(string email)
    {
        var normalized = email.Trim().ToLowerInvariant();
        return normalized.EndsWith("@" + Domain, StringComparison.Ordinal) || normalized.EndsWith("@" + LegacyDomain, StringComparison.Ordinal);
    }
}
