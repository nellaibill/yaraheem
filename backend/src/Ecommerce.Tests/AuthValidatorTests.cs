using Ecommerce.Modules.Identity.Application;
using Ecommerce.Modules.Identity.Application.Validators;
using Ecommerce.Modules.Identity.Contracts;
using Xunit;

namespace Ecommerce.Tests;

public class AuthValidatorTests
{
    private readonly RegisterRequestValidator _registerValidator = new();
    private readonly LoginRequestValidator _loginValidator = new();
    private readonly StaffLoginRequestValidator _staffLoginValidator = new();

    [Fact]
    public void Register_ValidRequest_Passes()
    {
        var request = new RegisterRequest("customer@example.com", "Str0ngPass", "Jane", "Doe", null);
        Assert.True(_registerValidator.Validate(request).IsValid);
    }

    [Theory]
    [InlineData("not-an-email", "Str0ngPass")]
    [InlineData("customer@example.com", "short1A")]
    [InlineData("customer@example.com", "nouppercase1")]
    [InlineData("customer@example.com", "NOLOWERCASE1")]
    [InlineData("customer@example.com", "NoDigitsHere")]
    public void Register_InvalidEmailOrWeakPassword_Fails(string email, string password)
    {
        var request = new RegisterRequest(email, password, "Jane", "Doe", null);
        Assert.False(_registerValidator.Validate(request).IsValid);
    }

    [Fact]
    public void Login_MissingPassword_Fails()
    {
        var request = new LoginRequest("customer@example.com", "");
        Assert.False(_loginValidator.Validate(request).IsValid);
    }

    [Theory]
    [InlineData("Owner", "Admin")]
    [InlineData("cashier", "Waiter")]
    [InlineData("Waiter", "Waiter")]
    [InlineData(" Kitchen ", "Kitchen")]
    public void StaffSeat_MapsToTheRoleItNeeds(string seat, string role)
    {
        Assert.Equal(role, StaffSeats.RoleFor(seat));
    }

    [Fact]
    public void StaffLogin_UsernameWithoutEmail_Passes()
    {
        Assert.True(_staffLoginValidator.Validate(new StaffLoginRequest("Cashier", "demo", "demo")).IsValid);
    }

    [Theory]
    [InlineData("Manager", "demo", "demo")]
    [InlineData("Owner", "", "demo")]
    [InlineData("Owner", "demo", "")]
    public void StaffLogin_UnknownRoleOrMissingField_Fails(string role, string username, string password)
    {
        Assert.False(_staffLoginValidator.Validate(new StaffLoginRequest(role, username, password)).IsValid);
    }
}
