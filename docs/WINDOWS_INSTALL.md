# Installing on the restaurant's own Windows PC

This puts the whole app (web pages and API) on one Windows PC in the restaurant, as a Windows service that starts with
the PC. Waiters' phones, the kitchen screen and the counter open it over the restaurant's Wi-Fi. It needs no internet.

| You want | Use |
|---|---|
| Dine-in only: tables, waiters' phones, kitchen screen, bills at the counter | **This guide** |
| Online ordering by customers over the internet, Razorpay, SMS sign-in | The Linux and Docker setup with HTTPS in [DEPLOYMENT.md](../DEPLOYMENT.md) |

## What you need

- A Windows 10 or 11 (64-bit) PC that stays on during service hours, on the restaurant network. A cable to the router
  is better than Wi-Fi for this PC.
- PostgreSQL 16 or newer installed on it (the EDB installer for Windows). Keep the `postgres` password it asks for.
- A fixed address for the PC: reserve its IP in the router, so the address on the waiters' phones never changes.
- Nothing else. The package carries its own .NET runtime.

## 1. Build the package (developer PC)

```powershell
.\deploy\publish.ps1
```

This makes `release\RestaurantErp` (about 120 MB). Copy that folder to the restaurant PC, for example with a pen drive.

## 2. Install (restaurant PC)

Open PowerShell **as Administrator** in the copied folder:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\deploy\install-service.ps1 -CreateDatabase -Gstin 33ABCDE1234F1Z5 -Fssai 12345678901234
```

Use the restaurant's real GSTIN and FSSAI licence number: they are printed on every bill. Leave out `-Gstin` if the
restaurant is not GST-registered. The script asks for:

1. the PostgreSQL `postgres` password, once, to create the app's own database login (`restaurant_erp`) with a
   generated password;
2. the admin's sign-in email and password (8 or more characters, letters and numbers). There is no default password.

It then:

- copies the app to `C:\RestaurantErp` and registers the **RestaurantErp** service (its own low-privilege account,
  delayed automatic start, restarts itself if it stops);
- writes `appsettings.Production.json` with the database login, a sign-in key and a payment-webhook secret made for this
  PC, the GSTIN and FSSAI. Only Administrators, SYSTEM and the service can read it;
- opens port 5280 in Windows Firewall, for private and domain networks only;
- starts the service and waits for it to answer at `http://localhost:5280/health`;
- removes the admin password from the settings file once the admin account exists.

A new install starts with an empty menu. Ya Raheem's own dishes and coupons are not loaded. It has 8 tables named
"Table 1" to "Table 8", and the admin is the only login.

## 3. First day

Sign in at `http://localhost:5280/admin/login` with the admin email and password, then:

1. **Menu:** add the categories and dishes with their prices.
2. **Portions:** in Inventory, set the portions available for each dish. A dish with 0 portions cannot be ordered.
3. **Tables:** rename the 8 tables or add more.
4. **Staff:** add a login for each waiter and for the kitchen.
5. **Phones and screens:** on the restaurant Wi-Fi, open `http://<PC address>:5280/staff/login`. The installer prints
   the PC's addresses at the end. Add it to the home screen of each waiter's phone and of the kitchen screen.

## 4. Backups

```powershell
.\deploy\schedule-backup.ps1 -CopyTo E:\RestaurantBackups
```

This backs up every night at 22:00 (`-At 23:30` to change it) to `C:\RestaurantErp\backups` and copies each backup to
`-CopyTo`. Use a pen drive or a second disk there, not the same disk. Daily backups are kept for 30 days. Back up by
hand at any time with `.\deploy\backup.ps1`.

Each nightly run writes `App_Data\backup-status.json`, and the admin dashboard shows a backup card: green when last
night's backup and its second copy worked, amber when there is no second copy or backups are not set up, red when the
last run failed or there has been no backup for a day and a half.

Once a month, check that a backup really restores. This does not touch the live data:

```powershell
.\deploy\restore.ps1 -File C:\RestaurantErp\backups\<newest>.dump -Drill
```

It restores into a scratch database and shows the menu items, tables, bills and payments in the backup next to the live
counts. To restore for real (it replaces all data, after a safety backup of the current data), run the same command
without `-Drill`, as Administrator.

## 5. Upgrading

Build a new package, copy it to the PC and run, as Administrator, from the new folder:

```powershell
.\deploy\install-service.ps1
```

It backs up the database first, then copies the new version. It keeps the settings, keys, logs and backups, so staff
stay signed in. The database changes itself on start.

## Where things are

| What | Where |
|---|---|
| Program | `C:\RestaurantErp` |
| Settings (database login, keys, GSTIN) | `C:\RestaurantErp\appsettings.Production.json` |
| Logs, one file a day, 14 days kept | `C:\RestaurantErp\logs` |
| Backups | `C:\RestaurantErp\backups` |
| Database password for backups | `C:\RestaurantErp\App_Data\pgpass.conf` |

To change the GSTIN, the FSSAI number or the port, run `install-service.ps1` again with `-Gstin`, `-Fssai` or `-Port`.
`.\deploy\uninstall-service.ps1` removes the service, the firewall rule and the backup task. It keeps the database,
the settings and the backups.

## Limits of an installed copy

- It is plain `http` on the restaurant network. Do not open port 5280 to the internet.
- Online ordering, Razorpay payments and SMS or WhatsApp sign-in need the internet setup in
  [DEPLOYMENT.md](../DEPLOYMENT.md).
