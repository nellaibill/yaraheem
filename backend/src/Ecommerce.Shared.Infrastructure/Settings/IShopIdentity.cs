namespace Ecommerce.Shared.Infrastructure.Settings;

/// <summary>The restaurant's name as entered in Admin → Settings → Bill settings, for customer messages.</summary>
public interface IShopIdentity
{
    Task<string> GetShopNameAsync(CancellationToken cancellationToken);
}
