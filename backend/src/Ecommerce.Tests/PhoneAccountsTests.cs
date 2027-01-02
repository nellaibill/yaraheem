using Ecommerce.Modules.Identity.Application;
using Xunit;

namespace Ecommerce.Tests;

/// <summary>Customer phone accounts open only with an OTP: their addresses are refused for password sign-in and registration.</summary>
public class PhoneAccountsTests
{
    [Fact]
    public void Each_number_has_its_own_reserved_address()
    {
        Assert.Equal("guest-9876543210@phone.customer.local", PhoneAccounts.EmailFor("9876543210"));
        Assert.True(PhoneAccounts.IsReserved(PhoneAccounts.EmailFor("9876543210")));
    }

    [Theory]
    [InlineData("guest-9876543210@yaraheem.local")]
    [InlineData("  GUEST-9876543210@Phone.Customer.Local ")]
    [InlineData("anything@phone.customer.local")]
    public void Old_bridge_and_new_phone_addresses_are_reserved(string email) => Assert.True(PhoneAccounts.IsReserved(email));

    [Theory]
    [InlineData("owner@restaurant.local")]
    [InlineData("someone@gmail.com")]
    [InlineData("guest@phone.customer.local.example.com")]
    public void Ordinary_addresses_are_not_reserved(string email) => Assert.False(PhoneAccounts.IsReserved(email));
}
