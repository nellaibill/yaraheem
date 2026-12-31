using Ecommerce.Modules.Identity.Domain;
using Ecommerce.Shared.Infrastructure.Options;
using Ecommerce.Shared.Infrastructure.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Ecommerce.Modules.Identity.Infrastructure;

public static class IdentitySeeder
{
    /// <summary>The known password of every demo account (demo and development installs only).</summary>
    public const string DemoPassword = "Admin@123";

    /// <summary>A demo owner account with the Admin role, so a demo can be opened with one tap.</summary>
    public const string DemoAdminEmail = "demo-admin@ecommerce.local";

    /// <summary>Demo installs: every role signs in with this username and password (pick the role on the sign-in screen).</summary>
    public const string DemoStaffUsername = "demo";
    public const string DemoStaffPassword = "demo";

    /// <summary>The owner account made from AdminSeed signs in with this username (or its email).</summary>
    public const string OwnerUsername = "admin";

    public static async Task SeedAsync(IdentityDbContext db, IPasswordHasher passwordHasher, IOptions<AdminSeedOptions> adminSeedOptions, ILogger logger, bool demoData = false, CancellationToken cancellationToken = default)
    {
        var roles = new[] { Role.WellKnown.Admin, Role.WellKnown.Customer, Role.WellKnown.DeliveryPartner, Role.WellKnown.Waiter, Role.WellKnown.Kitchen };
        foreach (var roleName in roles)
        {
            var normalized = roleName.ToUpperInvariant();
            var exists = await db.Roles.AnyAsync(r => r.NormalizedName == normalized, cancellationToken);
            if (!exists)
            {
                db.Roles.Add(new Role { Name = roleName, NormalizedName = normalized });
            }
        }

        await db.SaveChangesAsync(cancellationToken);

        var adminSeed = adminSeedOptions.Value;
        if (string.IsNullOrWhiteSpace(adminSeed.Password))
        {
            logger.LogWarning(
                "AdminSeed:Password is not configured — skipping admin account seeding. " +
                "Set it via user-secrets (dev) or the AdminSeed__Password environment variable to seed an admin account.");
        }
        else
        {
            var normalizedEmail = adminSeed.Email.Trim().ToLowerInvariant();
            var adminExists = await db.Users.AnyAsync(u => u.Email == normalizedEmail, cancellationToken);
            if (!adminExists)
            {
                var adminRole = await db.Roles.FirstAsync(r => r.NormalizedName == Role.WellKnown.Admin.ToUpperInvariant(), cancellationToken);

                var admin = new User
                {
                    Email = normalizedEmail,
                    Username = OwnerUsername,
                    PasswordHash = passwordHasher.Hash(adminSeed.Password),
                    FirstName = adminSeed.FirstName,
                    LastName = adminSeed.LastName,
                };
                admin.UserRoles.Add(new UserRole { UserId = admin.Id, RoleId = adminRole.Id });

                db.Users.Add(admin);
                await db.SaveChangesAsync(cancellationToken);
            }
            else
            {
                // Installs from before usernames: give the owner the username "admin" if no other owner has it.
                var admin = await db.Users.FirstAsync(u => u.Email == normalizedEmail, cancellationToken);
                var adminRoleName = Role.WellKnown.Admin.ToUpperInvariant();
                var taken = await db.Users.AnyAsync(
                    u => u.Username == OwnerUsername && u.Id != admin.Id && u.UserRoles.Any(ur => ur.Role.NormalizedName == adminRoleName),
                    cancellationToken);
                if (admin.Username is null && !taken)
                {
                    admin.Username = OwnerUsername;
                    await db.SaveChangesAsync(cancellationToken);
                }
            }
        }

        // Demo customers share a known password: only on development and demo installs.
        if (!demoData)
        {
            return;
        }

        // One demo account per role, all with username "demo": the sign-in screen's role choice picks which.
        // A cashier and a waiter share the Waiter role, so one account serves both.
        await EnsureDemoStaffAsync(db, passwordHasher, DemoAdminEmail, Role.WellKnown.Admin, "Owner", cancellationToken);
        await EnsureDemoStaffAsync(db, passwordHasher, "demo-cashier@ecommerce.local", Role.WellKnown.Waiter, "Cashier", cancellationToken);
        await EnsureDemoStaffAsync(db, passwordHasher, "demo-kitchen@ecommerce.local", Role.WellKnown.Kitchen, "Kitchen", cancellationToken);

        var customerRole = await db.Roles.FirstAsync(r => r.NormalizedName == Role.WellKnown.Customer.ToUpperInvariant(), cancellationToken);

        var demoCustomers = new[]
        {
            ("customer1@ecommerce.local", "Demo", "Customer1"),
            ("customer2@ecommerce.local", "Demo", "Customer2"),
        };

        foreach (var (email, firstName, lastName) in demoCustomers)
        {
            var exists = await db.Users.AnyAsync(u => u.Email == email, cancellationToken);
            if (exists)
            {
                continue;
            }

            var customer = new User
            {
                Email = email,
                PasswordHash = passwordHasher.Hash("Admin@123"),
                FirstName = firstName,
                LastName = lastName,
            };
            customer.UserRoles.Add(new UserRole { UserId = customer.Id, RoleId = customerRole.Id });

            db.Users.Add(customer);
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task EnsureDemoStaffAsync(
        IdentityDbContext db, IPasswordHasher passwordHasher, string email, string roleName, string lastName, CancellationToken cancellationToken)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, cancellationToken);
        if (user is null)
        {
            var role = await db.Roles.FirstAsync(r => r.NormalizedName == roleName.ToUpperInvariant(), cancellationToken);
            user = new User
            {
                Email = email,
                Username = DemoStaffUsername,
                PasswordHash = passwordHasher.Hash(DemoStaffPassword),
                FirstName = "Demo",
                LastName = lastName,
            };
            user.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = role.Id });
            db.Users.Add(user);
            await db.SaveChangesAsync(cancellationToken);
        }
        else if (user.Username is null)
        {
            // A demo account made before usernames: same username and password as the others.
            user.Username = DemoStaffUsername;
            user.PasswordHash = passwordHasher.Hash(DemoStaffPassword);
            await db.SaveChangesAsync(cancellationToken);
        }
    }
}
