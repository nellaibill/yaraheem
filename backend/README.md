# Ecommerce Backend

Production-ready modular monolith backend for the existing eCommerce frontend. Built with .NET 10, ASP.NET Core Minimal APIs, PostgreSQL, and EF Core (Npgsql). Lives entirely under `backend/` and does not touch the existing frontend.

## Architecture

Clean Architecture / DDD-inspired modular monolith. Each business module (`Identity`, `Catalog`, `Cart`, `Orders`, `Inventory`) is a standalone class library with its own layers:

```
Application/     use-case services, FluentValidation validators
Contracts/       DTOs (request/response records) — the module's public surface
Domain/          entities, enums
Infrastructure/  DbContext, IEntityTypeConfiguration<T> mappings
Endpoints/       Minimal API endpoint mapping extensions
```

`Ecommerce.Api` is the only composition root — it references every module and wires DI, auth, Swagger, Serilog, health checks, and endpoint mapping in `Program.cs`. Modules never reference the Api project. Cross-module calls go through a module's public `I*Service` interface (e.g. `Orders` calls `Cart`'s `ICartService`), never through another module's `DbContext` or `Domain` types directly, except where a direct read via `DbContext` is the pragmatic choice (e.g. `Cart` reading `Catalog`'s `Product` for price snapshots).

Each module owns its own `DbContext` and PostgreSQL schema (`identity`, `catalog`, `cart`, `orders`, `inventory`). Migrations for all five contexts live together in `Ecommerce.Database.Migrations`, organized by module folder, but are generated per-context.

## Database Schema

| Schema | Tables |
|---|---|
| `identity` | users, roles, user_roles, refresh_tokens |
| `catalog` | categories, products, product_images, product_variants |
| `inventory` | inventory_items, inventory_transactions |
| `cart` | carts, cart_items |
| `orders` | orders, order_items, order_status_history, addresses |

- UUID primary keys, `created_at`/`updated_at` timestamps, soft delete (`is_deleted`/`deleted_at`) on `users`, `categories`, `products`.
- snake_case table/column names applied via a shared EF Core convention (`SnakeCaseExtensions`).
- Foreign keys and unique/lookup indexes are defined per entity in `IEntityTypeConfiguration<T>` classes.

## Implemented API

**Auth** — `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me`

**Catalog / Categories** — `GET/POST /api/categories`, `GET /api/categories/tree` (nested, for nav menus), `GET/PUT/DELETE /api/categories/{id}` (write ops require `Admin`)

**Catalog / Products** — `GET /api/products` (pagination, `search`, `categoryId`, `isActive`, `sortBy` in `price|name|created_at`, `sortDescending`), `GET /api/products/featured`, `GET /api/products/slug/{slug}`, `GET/POST/PUT/DELETE /api/products/{id}` (write ops require `Admin`)

**Cart** — `GET /api/cart`, `POST /api/cart/items`, `PUT/DELETE /api/cart/items/{itemId}`, `DELETE /api/cart/clear` (authenticated user; one cart per user, auto-created on first add)

**Orders** — `POST /api/orders/checkout` (creates order from cart, processes payment, validates + deducts stock, clears cart), `GET /api/orders/my-orders`, `GET /api/orders/{id}`, `GET /api/orders/{id}/tracking` (status timeline; owner or `Admin`)

**Admin / Orders** — `GET /api/admin/orders` (filter by `status`, `orderNumber`, `customerEmail`, `fromDate`, `toDate`), `GET /api/admin/orders/{id}`, `PUT /api/admin/orders/{id}/status` (enforces `Pending→Confirmed→Processing→Shipped→Delivered`, cancellable from `Pending`/`Confirmed`/`Processing`; all `Admin` only)

**Admin / Products** — `GET/POST /api/admin/products/{id}/images`, `DELETE /api/admin/products/{id}/images/{imageId}`, `PUT /api/admin/products/{id}/images/reorder`, `PUT /api/admin/products/{id}/images/{imageId}/primary`, `GET/POST /api/admin/products/{id}/variants`, `PUT/DELETE /api/admin/products/{id}/variants/{variantId}` (all `Admin` only)

**Inventory** — `POST /api/inventory/adjust` (`Admin` only; records a `Purchase`/`Sale`/`Adjustment` transaction, rejects changes that would go negative)

**Admin / Inventory** — `GET /api/admin/inventory`, `GET /api/admin/inventory/low-stock` (threshold via `Inventory:LowStockThreshold`, default 5), `PUT /api/admin/inventory/{productId}/stock`, `POST /api/admin/inventory/adjustments` (reasons: `Purchase`/`Return`/`Damage`/`ManualCorrection`; all `Admin` only)

**Payments** — `POST /api/payments/orders/{orderId}/pay` (process/retry payment for a pending order; blocks duplicate successful payments), `GET /api/payments/orders/{orderId}`, `POST /api/payments/webhook` (provider callback; always 200 OK)

**Ops** — `GET /health` (Postgres health check)

All errors are returned as RFC 7807 `ProblemDetails` via a global `IExceptionHandler`. All successful responses are wrapped as `{ success, message, data }` (`Ecommerce.Shared.Kernel.ApiResponse<T>`); paginated list endpoints nest a `{ items, page, pageSize, totalCount, totalPages }` shape inside `data`. Swagger UI is available at `/swagger` in the `Development` environment, grouped by module tag (Auth/Catalog/Cart/Orders/Admin/Admin Products/Inventory/Admin Inventory/Payments), with JWT bearer auth wired into the UI.

## Security

- JWT access tokens (HMAC-SHA256, 15 min default) + rotating refresh tokens (7 day default, single-use — each refresh revokes the old token and issues a new one). App refuses to start if `Jwt:SigningKey` is missing or under 32 characters.
- Passwords hashed with ASP.NET Core's `PasswordHasher<T>` (PBKDF2).
- `Admin` and `Customer` roles seeded on startup; an admin user is seeded from `AdminSeed` configuration if `AdminSeed:Password` is set (otherwise seeding is skipped, not defaulted).
- CORS policy restricted to `Cors:AllowedOrigins` — an empty list denies all cross-origin requests rather than allowing any.
- Rate limiting on `/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`, and `/api/payments/webhook`.
- `POST /api/payments/webhook` requires a valid HMAC signature (`Payments:WebhookSecret`) — unsigned or mis-signed requests are rejected.
- See [`SECRETS.md`](./SECRETS.md) for how to configure all of the above locally and elsewhere.

## Setup

### 1. Start PostgreSQL

```bash
docker compose -f backend/docker-compose.yml up -d
```

### 2. Restore and build

```bash
cd backend
dotnet restore
dotnet build
```

### 3. Apply migrations (optional — the Api also auto-migrates on startup)

```bash
dotnet ef database update --project src/Ecommerce.Database.Migrations --startup-project src/Ecommerce.Api --context IdentityDbContext
dotnet ef database update --project src/Ecommerce.Database.Migrations --startup-project src/Ecommerce.Api --context CatalogDbContext
dotnet ef database update --project src/Ecommerce.Database.Migrations --startup-project src/Ecommerce.Api --context InventoryDbContext
dotnet ef database update --project src/Ecommerce.Database.Migrations --startup-project src/Ecommerce.Api --context CartDbContext
dotnet ef database update --project src/Ecommerce.Database.Migrations --startup-project src/Ecommerce.Api --context OrdersDbContext
```

### 4. Run the API

```bash
dotnet run --project src/Ecommerce.Api
```

Swagger UI: `https://localhost:<port>/swagger`. Seeded admin login is whatever `AdminSeed:Email`/`AdminSeed:Password` you configured (see [`SECRETS.md`](./SECRETS.md) — nothing is seeded if `AdminSeed:Password` is unset); demo logins (customers `customer1`/`customer2`, staff `waiter1`/`kitchen1`/`supervisor1`, delivery `partner1`/`partner2`, all `@ecommerce.local` with `Admin@123`) and sample orders are seeded **only in Development**, or where `Demo:SeedData` is `true` (a demo server). A restaurant's own server never gets them, and the destructive `POST /api/admin/demo/reset` endpoint is not mapped there either. On first run, catalog data is seeded to match the real frontend menu (`src/features/menu/data/menuData.ts` and `src/lib/foodImages.ts`) — 8 categories and 23 dishes with their real (external) photo URLs where the frontend has one — so `GET /api/products` and `GET /api/categories/tree` line up with what's already rendered client-side. `wwwroot/images/{products,categories,banners}` exist for future locally-hosted images; static file serving is enabled via `app.UseStaticFiles()`.

### Generating new migrations after model changes

```bash
dotnet ef migrations add <MigrationName> \
  --project src/Ecommerce.Database.Migrations \
  --startup-project src/Ecommerce.Api \
  --context <IdentityDbContext|CatalogDbContext|InventoryDbContext|CartDbContext|OrdersDbContext> \
  --output-dir Migrations/<Identity|Catalog|Inventory|Cart|Orders>
```

### Run tests

```bash
dotnet test
```

## Licence

Each restaurant's installation has a signed licence file (`App_Data\allbiz.licence`, or `Licence:Folder`) for its plan:
Silver, Gold or Platinum (D:\ERP\docs\AllBizERP-pricing-plan.md, section 5). It records the restaurant, the plan, how
many staff logins and devices it may use, any end date (yearly plans) and the one computer it runs on. The API checks
its signature offline. Licence files are made with the licence tool in `D:\ERP\tools\licence`.

- **Admin → Settings → Licence** shows the plan, what it includes, its limits and end date, and this computer's code;
  the owner adds the licence file there.
- **Silver** allows 3 staff logins and 3 devices at once; **Gold** 10 devices; **Platinum** has no limits. Website
  customers never count. A login or device over the limit is refused with the reason and the number to call.
- **Silver** bills tables under the owner's login (billing PC). **Gold** adds waiters' own logins (waiter screen), the
  kitchen display, coupons and the activity log. **Platinum** adds the ordering website, online payment, delivery
  partners and catering. Screens hide what the plan doesn't include and the API refuses it.
- **When a yearly plan ends**, everything keeps working through a grace period (30 days unless the licence says
  otherwise) with a red banner. After that the app is read-only: bills, reports and data still open, nothing new is
  saved (payments already taken online are still recorded). A new licence file brings it back at once.
- **Without a licence**, a restaurant's installation runs everything for a 30-day trial, then turns read-only the same way.
- **Development and demo installs** (`ASPNETCORE_ENVIRONMENT=Development`, or `Demo:SeedData`) need no licence.

## Configuration

CORS origins live in `src/Ecommerce.Api/appsettings.json`. The connection string, JWT signing key, admin seed password, and payment webhook secret are **not** in `appsettings.json` — see [`SECRETS.md`](./SECRETS.md) for how to supply them via user-secrets (dev) or environment variables (everywhere else). The app fails fast at startup if a required one is missing or too weak.

## Future Enhancements

Payments integration, coupons/discounts, wishlist, order/shipment notifications, product reviews & ratings, multi-address book per user (currently a shipping address is captured per-order), inventory deduction/reservation on order placement, admin dashboard analytics, full-text product search, rate limiting.
