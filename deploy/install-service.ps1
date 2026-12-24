#Requires -RunAsAdministrator
<#
.SYNOPSIS
  Installs or upgrades the Restaurant ERP as a Windows service on the restaurant's own PC or server.

.DESCRIPTION
  Run it from the published folder (made by publish.ps1), as Administrator.
  - Copies the app to -InstallDir (keeping settings, keys, logs and backups on an upgrade) and backs up the database first.
  - First install: with -CreateDatabase it creates a PostgreSQL login and database for the app with a generated password
    (you type the PostgreSQL "postgres" password once); without it, you type the password of an existing login.
  - Writes appsettings.Production.json (database login, keys made for this server, GSTIN and FSSAI) and
    App_Data\pgpass.conf, readable only by Administrators, SYSTEM and the service.
  - First install: asks for the admin's sign-in email and password. The password is removed from the settings file once
    the admin account exists.
  - Registers the "RestaurantErp" service (own low-privilege account, automatic delayed start, restarts on failure).
  - Opens the port in Windows Firewall for private and domain networks only.
  - Starts the service and checks it answers.

.EXAMPLE
  .\deploy\install-service.ps1 -CreateDatabase -Gstin 33ABCDE1234F1Z5 -Fssai 12345678901234   # first install
  .\deploy\install-service.ps1                            # upgrade: copy the new version, keep everything else
#>
param(
    [string]$InstallDir = 'C:\RestaurantErp',
    [int]$Port = 5280,
    [string]$DbHost = 'localhost',
    [int]$DbPort = 5432,
    [string]$Database = 'restaurant_erp',
    [string]$DbUser = 'restaurant_erp',
    [switch]$CreateDatabase,
    [switch]$ResetDbPassword,
    # Printed on every bill. Leave out to keep the current values (change them later by running this again with them).
    [string]$Gstin,
    [string]$Fssai,
    [string]$AdminEmail = 'admin@restaurant.local',
    [string]$PgBin
)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\common.ps1"
$source = Resolve-Path (Join-Path $PSScriptRoot '..')
if (-not (Test-Path (Join-Path $source 'Ecommerce.Api.exe'))) { throw "Run this from the published folder (it must contain Ecommerce.Api.exe)." }
$InstallDir = [IO.Path]::GetFullPath($InstallDir)
$PgBin = Find-PgBin $PgBin
$existing = Get-Service $ServiceName -ErrorAction SilentlyContinue
$settings = Read-AppSettings $InstallDir
$upgrade = $null -ne $settings

# ---------------------------------------------------------------- 1. back up and stop the running version
if ($upgrade -and (Test-Path (Join-Path $InstallDir 'App_Data\pgpass.conf'))) {
    Write-Step "Backing up the database before the upgrade"
    & (Join-Path $InstallDir 'deploy\backup.ps1') -InstallDir $InstallDir -Tag 'before-upgrade' -PgBin $PgBin
    if ($LASTEXITCODE) { throw "The backup failed, so the upgrade was stopped. Nothing was changed." }
}
if ($existing -and $existing.Status -ne 'Stopped') {
    Write-Step "Stopping the running service"
    Stop-Service $ServiceName -Force
    (Get-Service $ServiceName).WaitForStatus('Stopped', [TimeSpan]::FromSeconds(60))
}

# ---------------------------------------------------------------- 2. copy the app
if ($source.Path.TrimEnd('\') -ne $InstallDir.TrimEnd('\')) {
    Write-Step "Copying the app to $InstallDir"
    New-Item -ItemType Directory -Force $InstallDir | Out-Null
    # Mirror the new version, but never touch settings, keys, logs or backups.
    & robocopy.exe $source $InstallDir /MIR /NFL /NDL /NJH /NJS /NP /XD App_Data logs backups /XF appsettings.Production.json | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Copying files failed (robocopy exit code $LASTEXITCODE)." }
}
foreach ($d in 'App_Data', 'logs', 'backups') { New-Item -ItemType Directory -Force (Join-Path $InstallDir $d) | Out-Null }

# ---------------------------------------------------------------- 3. the service (created before the ACLs that name its account)
if (-not $existing) {
    Write-Step "Registering the $ServiceName service"
    New-Service -Name $ServiceName -BinaryPathName "`"$(Join-Path $InstallDir 'Ecommerce.Api.exe')`"" -DisplayName 'Restaurant ERP' `
        -Description 'Restaurant ERP web application and API' -StartupType Automatic | Out-Null
}
& sc.exe config $ServiceName binPath= "`"$(Join-Path $InstallDir 'Ecommerce.Api.exe')`"" start= delayed-auto obj= "$ServiceAccount" | Out-Null
& sc.exe failure $ServiceName reset= 86400 actions= restart/5000/restart/15000/restart/60000 | Out-Null
# The service's own account cannot register its event log source, so do it here.
if (-not [Diagnostics.EventLog]::SourceExists('Ecommerce.Api')) { New-EventLog -LogName Application -Source 'Ecommerce.Api' }
$pgService = Get-Service 'postgresql*' -ErrorAction SilentlyContinue | Select-Object -First 1
if ($DbHost -in 'localhost', '127.0.0.1' -and $pgService) { & sc.exe config $ServiceName depend= $pgService.Name | Out-Null }

# Only Administrators and SYSTEM may change the program files (a folder under C:\ otherwise lets any signed-in user modify it).
# Users and the service may read them; the service writes only its keys and logs.
& icacls.exe $InstallDir /inheritance:r /grant:r '*S-1-5-32-544:(OI)(CI)F' '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-545:(OI)(CI)RX' "${ServiceAccount}:(OI)(CI)RX" | Out-Null
if ($LASTEXITCODE) { throw "Could not set permissions on $InstallDir" }
Set-PrivateAcl (Join-Path $InstallDir 'App_Data') -ServiceModify
& icacls.exe (Join-Path $InstallDir 'logs') /grant "${ServiceAccount}:(OI)(CI)M" | Out-Null
Set-PrivateAcl (Join-Path $InstallDir 'backups')

# ---------------------------------------------------------------- 4. database login and settings
$cfg = if ($settings) { $settings } else { [pscustomobject]@{} }
$needPassword = -not $upgrade -or $CreateDatabase -or $ResetDbPassword
if ($needPassword) {
    $psql = Join-Path $PgBin 'psql.exe'
    if ($CreateDatabase -or $ResetDbPassword) {
        Write-Step "Creating the database login '$DbUser' and database '$Database'"
        $super = ConvertFrom-SecureText (Read-Host "Password of the PostgreSQL 'postgres' user on $DbHost" -AsSecureString)
        $dbPassword = New-StrongPassword
        $env:PGPASSWORD = $super
        try {
            $sql = @"
DO `$`$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = '$DbUser') THEN
    ALTER ROLE "$DbUser" WITH LOGIN CREATEDB PASSWORD '$dbPassword';
  ELSE
    CREATE ROLE "$DbUser" WITH LOGIN CREATEDB PASSWORD '$dbPassword';
  END IF;
END `$`$;
"@
            $sql | & $psql -h $DbHost -p $DbPort -U postgres -d postgres -v ON_ERROR_STOP=1 -q
            if ($LASTEXITCODE) { throw "Could not create the login. Check the postgres password." }
            $exists = & $psql -h $DbHost -p $DbPort -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$Database'"
            if (-not $exists) {
                & $psql -h $DbHost -p $DbPort -U postgres -d postgres -v ON_ERROR_STOP=1 -q -c "CREATE DATABASE `"$Database`" OWNER `"$DbUser`" ENCODING 'UTF8' TEMPLATE template0"
                if ($LASTEXITCODE) { throw "Could not create the database." }
            } else {
                Write-Host "   Database '$Database' already exists; the app will use it." -ForegroundColor Yellow
            }
        } finally { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue; $super = $null }
    } else {
        $dbPassword = ConvertFrom-SecureText (Read-Host "Password of the PostgreSQL login '$DbUser'" -AsSecureString)
        $env:PGPASSWORD = $dbPassword
        try {
            & $psql -h $DbHost -p $DbPort -U $DbUser -d $Database -tAc 'SELECT 1' | Out-Null
            if ($LASTEXITCODE) { throw "Could not sign in to database '$Database' as '$DbUser'. Check the password, or use -CreateDatabase." }
        } finally { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
    }

    Write-Step "Writing settings (readable only by Administrators, SYSTEM and the service)"
    $conn = "Host=$DbHost;Port=$DbPort;Database=$Database;Username=$DbUser;Password=$(Format-ConnValue $dbPassword)"
    Set-Setting $cfg 'ConnectionStrings:PostgreSql' $conn

    $pgpass = Join-Path $InstallDir 'App_Data\pgpass.conf'
    $line = '{0}:{1}:*:{2}:{3}' -f (Format-PgPassField $DbHost), $DbPort, (Format-PgPassField $DbUser), (Format-PgPassField $dbPassword)
    Set-Content $pgpass $line -Encoding ASCII
    Set-PrivateAcl $pgpass
    $dbPassword = $null
}

# Made once per server and kept on later runs: the key that signs logins (staff stay signed in after an upgrade) and the
# secret that checks payment webhooks. The web app comes from this server's own address, so no other site may call it.
if (-not $cfg.Jwt.SigningKey) { Set-Setting $cfg 'Jwt:SigningKey' (New-StrongPassword 64) }
if (-not $cfg.Payments.WebhookSecret) { Set-Setting $cfg 'Payments:WebhookSecret' (New-StrongPassword 40) }
Set-Setting $cfg 'DataProtection:KeyPath' (Join-Path $InstallDir 'App_Data\keys')
Set-Setting $cfg 'Cors:SameOriginOnly' $true
Set-Setting $cfg 'Demo:SeedData' $false
# Ya Raheem's own menu and coupons are not loaded: the owner adds their own dishes and prices.
if (-not $upgrade) { Set-Setting $cfg 'Seed:StarterData' $false }
Set-Setting $cfg 'Urls' "http://0.0.0.0:$Port"
if ($PSBoundParameters.ContainsKey('Gstin')) { Set-Setting $cfg 'DineInBilling:Gstin' $Gstin.Trim().ToUpperInvariant() }
if ($PSBoundParameters.ContainsKey('Fssai')) { Set-Setting $cfg 'DineInBilling:FssaiLicenseNumber' $Fssai.Trim() }

if (-not $upgrade) {
    # The first admin: the owner's own email and password. There is no default password.
    Write-Step "The admin's sign-in"
    $email = Read-Host "Admin sign-in email [$AdminEmail]"
    if (-not $email) { $email = $AdminEmail }
    while ($true) {
        $pw = ConvertFrom-SecureText (Read-Host "Admin password (8 or more characters, letters and numbers)" -AsSecureString)
        if ($pw.Length -lt 8 -or $pw -notmatch '[A-Za-z]' -or $pw -notmatch '\d') { Write-Host "   Too weak. Try again." -ForegroundColor Yellow; continue }
        $again = ConvertFrom-SecureText (Read-Host "Type it again" -AsSecureString)
        if ($again -ne $pw) { Write-Host "   They don't match. Try again." -ForegroundColor Yellow; continue }
        break
    }
    Set-Setting $cfg 'AdminSeed:Email' $email
    Set-Setting $cfg 'AdminSeed:Password' $pw
    $pw = $null; $again = $null
}
Save-AppSettings $cfg $InstallDir

# ---------------------------------------------------------------- 5. firewall
$rule = "Restaurant ERP (TCP $Port)"
if (-not (Get-NetFirewallRule -DisplayName $rule -ErrorAction SilentlyContinue)) {
    Write-Step "Allowing TCP $Port through Windows Firewall (private and domain networks)"
    New-NetFirewallRule -DisplayName $rule -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow -Profile Private, Domain | Out-Null
}

# ---------------------------------------------------------------- 6. start and check
Write-Step "Starting the service"
Start-Service $ServiceName
$ok = $false
for ($i = 0; $i -lt 60 -and -not $ok; $i++) {
    Start-Sleep -Seconds 2
    try { $ok = (Invoke-WebRequest "http://localhost:$Port/health" -UseBasicParsing -TimeoutSec 3).Content -eq 'Healthy' } catch { }
}
if (-not $ok) {
    Write-Host "The service did not answer within 2 minutes. Look at the newest file in $InstallDir\logs." -ForegroundColor Red
    exit 1
}
if ($cfg.AdminSeed.Password) {
    # The admin account now exists; the typed password need not stay on disk.
    Remove-Setting $cfg 'AdminSeed:Password'
    Save-AppSettings $cfg $InstallDir
}

$ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -ExpandProperty IPAddress
Write-Host ""
Write-Host "Restaurant ERP is running (version $(Get-Content (Join-Path $InstallDir 'version.txt') -ErrorAction SilentlyContinue))." -ForegroundColor Green
Write-Host "  On this computer:  http://localhost:$Port"
foreach ($ip in $ips) { Write-Host "  On the restaurant network (waiters' phones, kitchen screen, counter): http://${ip}:$Port" }
if (-not $upgrade) {
    Write-Host ""
    Write-Host "First sign-in: http://localhost:$Port/admin/login with the admin email and password you just typed." -ForegroundColor Yellow
    Write-Host "Then add the tables, the menu and a login for each waiter and the kitchen."
    Write-Host "Next: set up nightly backups with  deploy\schedule-backup.ps1"
}
