using System.Security.Cryptography;
using System.Text;
using Ecommerce.Modules.Identity.Contracts;
using Ecommerce.Modules.Identity.Domain;
using Ecommerce.Modules.Identity.Infrastructure;
using Ecommerce.Shared.Infrastructure.Settings;
using Ecommerce.Shared.Infrastructure.Sms;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace Ecommerce.Modules.Identity.Application;

public sealed class OtpService(IdentityDbContext db, ISmsSender smsSender, IShopIdentity shopIdentity, IHostEnvironment environment, IConfiguration configuration) : IOtpService
{
    /// <summary>
    /// The code goes back in the response (and shows on the OTP screen) only on development and demo installs
    /// (Demo:SeedData), which hold sample data and send no SMS. A restaurant's own server never returns it.
    /// </summary>
    private bool ShowCode => environment.IsDevelopment() || configuration.GetValue("Demo:SeedData", false);

    private const int OtpExpiryMinutes = 5;
    private const int OtpLength = 6;

    public async Task<RequestOtpResponse> RequestAsync(string phoneNumber, CancellationToken cancellationToken)
    {
        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString($"D{OtpLength}");

        db.OtpChallenges.Add(new OtpChallenge
        {
            PhoneNumber = phoneNumber,
            CodeHash = HashCode(code),
            ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(OtpExpiryMinutes),
        });
        await db.SaveChangesAsync(cancellationToken);

        // DLT wording (SmsTemplates): "<code> is your OTP to sign in to <restaurant>. It is valid for 5 minutes..."
        var shopName = await shopIdentity.GetShopNameAsync(cancellationToken);
        await smsSender.SendAsync(phoneNumber, SmsTemplate.Otp, [code, shopName], cancellationToken);

        return new RequestOtpResponse(ShowCode ? code : null);
    }

    public async Task<VerifyOtpResponse> VerifyAsync(string phoneNumber, string code, CancellationToken cancellationToken)
    {
        var challenge = await db.OtpChallenges
            .Where(o => o.PhoneNumber == phoneNumber)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);

        if (challenge is null || !challenge.IsActive)
        {
            return new VerifyOtpResponse(false);
        }

        if (challenge.CodeHash != HashCode(code))
        {
            challenge.FailedAttempts += 1;
            await db.SaveChangesAsync(cancellationToken);
            return new VerifyOtpResponse(false);
        }

        challenge.VerifiedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return new VerifyOtpResponse(true);
    }

    private static string HashCode(string code) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(code)));
}
