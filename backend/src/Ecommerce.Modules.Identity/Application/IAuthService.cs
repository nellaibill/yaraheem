using Ecommerce.Modules.Identity.Contracts;

namespace Ecommerce.Modules.Identity.Application;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken);

    /// <summary>Signs staff in by role and username (an owner may still type their email).</summary>
    Task<AuthResponse> StaffLoginAsync(StaffLoginRequest request, CancellationToken cancellationToken);

    /// <summary>After a correct OTP: the customer account for this number (made on first sign-in), signed in.</summary>
    Task<AuthResponse> SignInWithVerifiedPhoneAsync(string phoneNumber, CancellationToken cancellationToken);
    Task<AuthResponse> RefreshAsync(RefreshTokenRequest request, CancellationToken cancellationToken);
    Task<UserDto> GetCurrentUserAsync(Guid userId, CancellationToken cancellationToken);
    /// <summary>Frees the signed-out device for the licence's devices count.</summary>
    void SignedOut();

    /// <summary>
    /// Always succeeds regardless of whether the email exists, so callers can't use this to
    /// enumerate accounts. DevOnlyResetToken is populated only outside Production.
    /// </summary>
    Task<ForgotPasswordResponse> ForgotPasswordAsync(string email, CancellationToken cancellationToken);

    Task ResetPasswordAsync(string token, string newPassword, CancellationToken cancellationToken);
}
