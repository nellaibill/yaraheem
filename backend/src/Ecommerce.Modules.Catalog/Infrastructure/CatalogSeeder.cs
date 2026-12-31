using Ecommerce.Modules.Catalog.Domain;
using Ecommerce.Modules.Inventory.Domain;
using Ecommerce.Modules.Inventory.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Ecommerce.Modules.Catalog.Infrastructure;

// A generic starter menu for a new install or a demo: dishes most Indian family restaurants serve, at typical prices.
// The owner edits or deletes them in Admin → Menu. Category keys match the frontend's MenuCategory values.
// Dishes without a photo get the app's generated dish visual (ThumbnailUrl null, no ProductImage).
public static class CatalogSeeder
{
    private sealed record CategorySeed(string Key, string Name, int DisplayOrder);

    private sealed record ProductSeed(
        string Id, string Name, string Description, decimal Price, string CategoryKey,
        bool IsFeatured, string? ImageUrl);

    private static readonly CategorySeed[] Categories =
    [
        new("biryani", "Biryani", 1),
        new("rice-noodles", "Rice & Noodles", 2),
        new("chicken-specials", "Starters & Curries", 3),
        new("burgers-wraps", "Rolls & Burgers", 4),
        new("sides-breads", "Breads & Sides", 5),
        new("beverages", "Drinks", 6),
        new("combos", "Meals & Combos", 7),
        new("desserts", "Desserts", 8),
    ];

    private static readonly ProductSeed[] Products =
    [
        new("chicken-biryani", "Chicken Biryani",
            "Basmati rice dum-cooked with chicken, whole spices and fried onions, served with raita.",
            220m, "biryani", true,
            "https://upload.wikimedia.org/wikipedia/commons/5/5a/Chicken_biriyani_%40_Star_Ambur_Biriyani_%287519153014%29.jpg"),
        new("mutton-biryani", "Mutton Biryani",
            "Tender mutton pieces layered with fragrant rice and slow-cooked on dum.",
            320m, "biryani", true, null),
        new("veg-biryani", "Veg Biryani",
            "Seasonal vegetables and paneer cooked with rice, mint and spices.",
            180m, "biryani", false, null),
        new("egg-biryani", "Egg Biryani",
            "Spiced rice with two masala-coated boiled eggs.",
            190m, "biryani", false, null),
        new("veg-fried-rice", "Veg Fried Rice",
            "Fresh vegetables and rice tossed on a high flame with soy and garlic.",
            150m, "rice-noodles", false, null),
        new("chicken-fried-rice", "Chicken Fried Rice",
            "Wok-tossed rice with shredded chicken, spring onion and soy.",
            180m, "rice-noodles", false,
            "https://upload.wikimedia.org/wikipedia/commons/5/5b/Chicken_fried_rice_-_Stir_Fry_by_CK_2023-12-02.jpg"),
        new("chicken-noodles", "Chicken Noodles",
            "Hakka noodles stir-fried with chicken, capsicum and chilli-garlic sauce.",
            180m, "rice-noodles", false,
            "https://upload.wikimedia.org/wikipedia/commons/6/6e/Chicken_noodles_01.jpg"),
        new("chicken-65", "Chicken 65",
            "Spicy deep-fried chicken bites tossed with curry leaves.",
            200m, "chicken-specials", true,
            "https://upload.wikimedia.org/wikipedia/commons/5/5d/Chicken_65_%28Dish%29.jpg"),
        new("butter-chicken", "Butter Chicken",
            "Grilled chicken in a rich tomato and butter gravy.",
            260m, "chicken-specials", false,
            "https://upload.wikimedia.org/wikipedia/commons/4/44/Butter_Chicken_%282446546141%29.jpg"),
        new("pepper-chicken", "Pepper Chicken",
            "Chicken roasted with crushed black pepper and curry leaves.",
            220m, "chicken-specials", false,
            "https://upload.wikimedia.org/wikipedia/commons/1/1c/Dakshin_-_kozhi_varuval_%28332922772%29.jpg"),
        new("paneer-butter-masala", "Paneer Butter Masala",
            "Soft paneer cubes in a creamy tomato and cashew gravy.",
            220m, "chicken-specials", true, null),
        new("gobi-manchurian", "Gobi Manchurian",
            "Crispy cauliflower tossed in a tangy Indo-Chinese sauce.",
            160m, "chicken-specials", false, null),
        new("chicken-shawarma", "Chicken Shawarma Roll",
            "Spiced chicken rolled in flatbread with garlic sauce and pickled vegetables.",
            120m, "burgers-wraps", false,
            "https://upload.wikimedia.org/wikipedia/commons/8/8e/Chicken_Shawarma_Wrap_-_Lavash_2024-09-11.jpg"),
        new("veg-burger", "Veg Burger",
            "A crispy vegetable patty with lettuce, onion and mayo in a soft bun.",
            110m, "burgers-wraps", false, null),
        new("butter-naan", "Butter Naan",
            "Tandoor-baked naan brushed with butter.",
            50m, "sides-breads", true, null),
        new("parotta", "Parotta (2 pcs)",
            "Flaky layered parotta, hot off the tawa.",
            40m, "sides-breads", false,
            "https://upload.wikimedia.org/wikipedia/commons/f/f8/Parotta_from_Kerala.jpg"),
        new("chapati", "Chapati (2 pcs)",
            "Soft whole-wheat chapati.",
            40m, "sides-breads", false, null),
        new("french-fries", "French Fries",
            "Golden, crispy fries with a sprinkle of seasoning.",
            100m, "sides-breads", false, null),
        new("fresh-lime-soda", "Fresh Lime Soda",
            "Freshly squeezed lime with soda, sweet or salted.",
            60m, "beverages", false, null),
        new("masala-chaas", "Masala Chaas",
            "Chilled spiced buttermilk with mint and roasted cumin.",
            50m, "beverages", false, null),
        new("filter-coffee", "Filter Coffee",
            "South Indian filter coffee with frothy hot milk.",
            40m, "beverages", true, null),
        new("mango-lassi", "Mango Lassi",
            "Thick chilled yogurt blended with mango pulp.",
            80m, "beverages", false, null),
        new("south-indian-meals", "South Indian Meals",
            "Rice, sambar, rasam, two vegetables, curd, papad and pickle.",
            150m, "combos", true,
            "https://upload.wikimedia.org/wikipedia/commons/5/5d/Veg_Full_Meals_in_Tamil_Nadu.JPG"),
        new("family-combo", "Family Combo",
            "A meal for 4: chicken biryani, Chicken 65, butter naan, paneer butter masala and drinks.",
            899m, "combos", false, null),
        new("gulab-jamun", "Gulab Jamun (2 pcs)",
            "Warm milk dumplings soaked in cardamom sugar syrup.",
            60m, "desserts", false, null),
        new("ice-cream", "Ice Cream",
            "Two scoops: vanilla, chocolate or strawberry.",
            70m, "desserts", false, null),
    ];

    // Demo installs only: a South Indian tiffin counter's menu, to show quick billing (tap Idli, Dosa, Tea, pay).
    // The pictures are simple drawings served by the app itself (wwwroot/images/dishes), so they show offline too.
    private static readonly ProductSeed[] TiffinDemo =
    [
        new("tiffin-idli", "Idli (2 pcs)", "Steamed rice cakes with sambar and chutney.", 30m, "tiffin", true, "/images/dishes/idli.svg"),
        new("tiffin-plain-dosa", "Plain Dosa", "Thin crisp dosa with sambar and chutney.", 40m, "tiffin", true, "/images/dishes/dosa.svg"),
        new("tiffin-masala-dosa", "Masala Dosa", "Dosa with potato masala inside.", 60m, "tiffin", true, "/images/dishes/masala-dosa.svg"),
        new("tiffin-medu-vada", "Medu Vada (2 pcs)", "Crisp urad dal vada with chutney.", 30m, "tiffin", false, "/images/dishes/vada.svg"),
        new("tiffin-ven-pongal", "Ven Pongal", "Rice and moong dal with pepper, cumin and ghee.", 50m, "tiffin", false, "/images/dishes/pongal.svg"),
        new("tiffin-poori-masala", "Poori Masala", "Two pooris with potato masala.", 50m, "tiffin", false, "/images/dishes/poori.svg"),
        new("tiffin-rava-upma", "Rava Upma", "Semolina upma with vegetables.", 35m, "tiffin", false, "/images/dishes/upma.svg"),
        new("tiffin-tea", "Tea", "Hot milk tea.", 12m, "tiffin", false, "/images/dishes/tea.svg"),
        new("tiffin-coffee", "Coffee", "Hot filter coffee in a tumbler.", 15m, "tiffin", false, "/images/dishes/coffee.svg"),
    ];

    /// <summary>Adds the demo "Tiffin &amp; Tea" section, first on the menu, once. Demo and development installs only.</summary>
    public static async Task SeedTiffinDemoAsync(CatalogDbContext catalogDb, InventoryDbContext inventoryDb, CancellationToken cancellationToken = default)
    {
        if (await catalogDb.Categories.AnyAsync(c => c.Slug == "tiffin", cancellationToken))
        {
            return;
        }

        var category = new Category { Name = "Tiffin & Tea", Slug = "tiffin", DisplayOrder = 0 };
        catalogDb.Categories.Add(category);
        await catalogDb.SaveChangesAsync(cancellationToken);

        var products = TiffinDemo
            .Select(p => new Product
            {
                Name = p.Name,
                Slug = p.Id,
                Description = p.Description,
                Sku = $"DISH-{p.Id.ToUpperInvariant()}",
                Price = p.Price,
                ThumbnailUrl = p.ImageUrl,
                CategoryId = category.Id,
                IsFeatured = p.IsFeatured,
                IsPublished = true,
            })
            .ToList();
        catalogDb.Products.AddRange(products);
        await catalogDb.SaveChangesAsync(cancellationToken);

        inventoryDb.InventoryItems.AddRange(products.Select(p => new InventoryItem { ProductId = p.Id, QuantityOnHand = 100 }));
        await inventoryDb.SaveChangesAsync(cancellationToken);
    }

    public static async Task SeedAsync(CatalogDbContext catalogDb, InventoryDbContext inventoryDb, CancellationToken cancellationToken = default)
    {
        if (await catalogDb.Categories.AnyAsync(cancellationToken))
        {
            return;
        }

        var categoriesByKey = Categories.ToDictionary(
            c => c.Key,
            c => new Category { Name = c.Name, Slug = c.Key, DisplayOrder = c.DisplayOrder });

        catalogDb.Categories.AddRange(categoriesByKey.Values);
        await catalogDb.SaveChangesAsync(cancellationToken);

        var products = Products.Select(p =>
        {
            var product = new Product
            {
                Name = p.Name,
                Slug = p.Id,
                Description = p.Description,
                Sku = $"DISH-{p.Id.ToUpperInvariant()}",
                Price = p.Price,
                ThumbnailUrl = p.ImageUrl,
                CategoryId = categoriesByKey[p.CategoryKey].Id,
                IsFeatured = p.IsFeatured,
                IsPublished = true,
            };

            if (p.ImageUrl is not null)
            {
                product.Images.Add(new ProductImage
                {
                    ImageUrl = p.ImageUrl,
                    AltText = $"{p.Name} photo",
                    DisplayOrder = 0,
                    IsPrimary = true,
                });
            }

            return product;
        }).ToList();

        catalogDb.Products.AddRange(products);
        await catalogDb.SaveChangesAsync(cancellationToken);

        inventoryDb.InventoryItems.AddRange(products.Select(p => new InventoryItem { ProductId = p.Id, QuantityOnHand = 100 }));
        await inventoryDb.SaveChangesAsync(cancellationToken);
    }
}
