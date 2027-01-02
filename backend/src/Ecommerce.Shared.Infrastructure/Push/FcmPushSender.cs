using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Ecommerce.Shared.Infrastructure.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Ecommerce.Shared.Infrastructure.Push;

/// <summary>
/// Firebase Cloud Messaging HTTP v1 sender. Signs in with the service account (a short JWT exchanged for
/// an access token, cached for most of its hour) and sends one message per device. Free of charge.
/// </summary>
public sealed class FcmPushSender(HttpClient httpClient, IOptions<PushOptions> options, ILogger<FcmPushSender> logger) : IPushSender
{
    private const string Scope = "https://www.googleapis.com/auth/firebase.messaging";

    private static readonly SemaphoreSlim AccessTokenLock = new(1, 1);
    private static string? _accessToken;
    private static DateTimeOffset _accessTokenExpiresAt;
    private static ServiceAccount? _account;
    private static string? _accountPath;

    public bool IsConfigured => LoadAccount() is not null;

    public async Task<PushResult> SendAsync(IReadOnlyList<string> deviceTokens, PushMessage message, CancellationToken cancellationToken)
    {
        var account = LoadAccount();
        if (account is null || deviceTokens.Count == 0) return PushResult.None;

        string bearer;
        try
        {
            bearer = await GetAccessTokenAsync(account, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Firebase sign-in failed: app notifications not sent.");
            return PushResult.None;
        }

        var delivered = 0;
        var invalid = new List<string>();
        foreach (var token in deviceTokens)
        {
            var payload = new
            {
                message = new
                {
                    token,
                    notification = new { title = message.Title, body = message.Body },
                    data = message.Url is null ? null : new Dictionary<string, string> { ["url"] = message.Url },
                    android = new { priority = "high", notification = new { channel_id = "orders", sound = "default" } },
                },
            };
            using var request = new HttpRequestMessage(HttpMethod.Post, $"https://fcm.googleapis.com/v1/projects/{account.ProjectId}/messages:send")
            {
                Content = JsonContent.Create(payload, options: new JsonSerializerOptions { DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull }),
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearer);

            try
            {
                using var response = await httpClient.SendAsync(request, cancellationToken);
                if (response.IsSuccessStatusCode)
                {
                    delivered++;
                    continue;
                }
                var body = await response.Content.ReadAsStringAsync(cancellationToken);
                if (response.StatusCode == HttpStatusCode.NotFound || body.Contains("UNREGISTERED", StringComparison.Ordinal))
                    invalid.Add(token);
                else
                    logger.LogWarning("Firebase rejected a notification. Status={Status} Body={Body}", response.StatusCode, body);
            }
            catch (HttpRequestException ex)
            {
                logger.LogWarning(ex, "Firebase could not be reached.");
            }
        }

        return new PushResult(delivered, invalid);
    }

    private ServiceAccount? LoadAccount()
    {
        var path = options.Value.ServiceAccountPath;
        if (string.IsNullOrWhiteSpace(path)) return null;
        if (_account is not null && _accountPath == path) return _account;
        try
        {
            var account = JsonSerializer.Deserialize<ServiceAccount>(File.ReadAllText(path));
            if (account is null || string.IsNullOrWhiteSpace(account.ProjectId) || string.IsNullOrWhiteSpace(account.ClientEmail) || string.IsNullOrWhiteSpace(account.PrivateKey))
            {
                logger.LogError("Push:ServiceAccountPath does not hold a Firebase service account.");
                return null;
            }
            (_account, _accountPath) = (account, path);
            return account;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException)
        {
            logger.LogError(ex, "Could not read the Firebase service account file.");
            return null;
        }
    }

    private async Task<string> GetAccessTokenAsync(ServiceAccount account, CancellationToken cancellationToken)
    {
        if (_accessToken is not null && DateTimeOffset.UtcNow < _accessTokenExpiresAt) return _accessToken;
        await AccessTokenLock.WaitAsync(cancellationToken);
        try
        {
            if (_accessToken is not null && DateTimeOffset.UtcNow < _accessTokenExpiresAt) return _accessToken;

            var tokenUri = string.IsNullOrWhiteSpace(account.TokenUri) ? "https://oauth2.googleapis.com/token" : account.TokenUri;
            var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            var header = Base64Url(JsonSerializer.SerializeToUtf8Bytes(new { alg = "RS256", typ = "JWT" }));
            var claims = Base64Url(JsonSerializer.SerializeToUtf8Bytes(new { iss = account.ClientEmail, scope = Scope, aud = tokenUri, iat = now, exp = now + 3600 }));
            using var rsa = RSA.Create();
            rsa.ImportFromPem(account.PrivateKey);
            var signature = Base64Url(rsa.SignData(Encoding.ASCII.GetBytes($"{header}.{claims}"), HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1));

            using var response = await httpClient.PostAsync(tokenUri, new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"] = "urn:ietf:params:oauth:grant-type:jwt-bearer",
                ["assertion"] = $"{header}.{claims}.{signature}",
            }), cancellationToken);
            response.EnsureSuccessStatusCode();
            var token = await response.Content.ReadFromJsonAsync<AccessTokenResponse>(cancellationToken)
                        ?? throw new InvalidOperationException("Empty token response from Google.");
            _accessToken = token.AccessToken;
            _accessTokenExpiresAt = DateTimeOffset.UtcNow.AddSeconds(Math.Max(60, token.ExpiresIn - 300));
            return _accessToken;
        }
        finally
        {
            AccessTokenLock.Release();
        }
    }

    private static string Base64Url(byte[] bytes) => Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private sealed record ServiceAccount(
        [property: JsonPropertyName("project_id")] string ProjectId,
        [property: JsonPropertyName("client_email")] string ClientEmail,
        [property: JsonPropertyName("private_key")] string PrivateKey,
        [property: JsonPropertyName("token_uri")] string? TokenUri);

    private sealed record AccessTokenResponse(
        [property: JsonPropertyName("access_token")] string AccessToken,
        [property: JsonPropertyName("expires_in")] int ExpiresIn);
}
