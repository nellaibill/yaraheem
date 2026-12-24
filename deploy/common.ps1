# Shared helpers for the deploy scripts. Dot-source it:  . "$PSScriptRoot\common.ps1"

$ServiceName = 'RestaurantErp'
$ServiceAccount = "NT SERVICE\$ServiceName"

function Find-PgBin {
    param([string]$Hint)
    if ($Hint -and (Test-Path (Join-Path $Hint 'pg_dump.exe'))) { return $Hint }
    $dirs = Get-ChildItem 'C:\Program Files\PostgreSQL' -Directory -ErrorAction SilentlyContinue |
        Sort-Object { [int]($_.Name -replace '\D', '') } -Descending
    foreach ($d in $dirs) {
        $bin = Join-Path $d.FullName 'bin'
        if (Test-Path (Join-Path $bin 'pg_dump.exe')) { return $bin }
    }
    throw "PostgreSQL tools (pg_dump.exe) were not found. Install PostgreSQL, or pass -PgBin 'C:\Program Files\PostgreSQL\<version>\bin'."
}

function ConvertFrom-SecureText([Security.SecureString]$Secure) {
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secure)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}

function New-StrongPassword([int]$Length = 28) {
    $chars = [char[]]'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
    $bytes = New-Object byte[] $Length
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    -join ($bytes | ForEach-Object { $chars[$_ % $chars.Length] })
}

# Npgsql connection-string value: quote it when it holds ; or quotes.
function Format-ConnValue([string]$Value) {
    if ($Value -match '[;"''=]') { '"' + $Value.Replace('"', '""') + '"' } else { $Value }
}

# pgpass.conf field: escape \ and :
function Format-PgPassField([string]$Value) { $Value.Replace('\', '\\').Replace(':', '\:') }

# Only Administrators, SYSTEM and (optionally) the service account may read the file or folder.
function Set-PrivateAcl {
    param([string]$Path, [switch]$ServiceRead, [switch]$ServiceModify)
    $grants = @('*S-1-5-32-544:(OI)(CI)F', '*S-1-5-18:(OI)(CI)F')
    if (-not (Test-Path $Path -PathType Container)) { $grants = @('*S-1-5-32-544:F', '*S-1-5-18:F') }
    $svc = if ($ServiceModify) { 'M' } elseif ($ServiceRead) { 'R' } else { $null }
    if ($svc) { $grants += if (Test-Path $Path -PathType Container) { "${ServiceAccount}:(OI)(CI)$svc" } else { "${ServiceAccount}:$svc" } }
    $icaclsArgs = @($Path, '/inheritance:r') + ($grants | ForEach-Object { '/grant:r'; $_ })
    & icacls.exe @icaclsArgs | Out-Null
    if ($LASTEXITCODE) { throw "Could not set permissions on $Path" }
}

function Read-AppSettings([string]$InstallDir) {
    $f = Join-Path $InstallDir 'appsettings.Production.json'
    if (Test-Path $f) { Get-Content $f -Raw | ConvertFrom-Json } else { $null }
}

function Get-ConnPart([string]$Conn, [string]$Key) {
    foreach ($p in $Conn -split ';') {
        $kv = $p -split '=', 2
        if ($kv.Count -eq 2 -and $kv[0].Trim() -ieq $Key) { return $kv[1].Trim().Trim('"') }
    }
    $null
}

function Write-Step([string]$Text) { Write-Host "-> $Text" -ForegroundColor Cyan }

# appsettings.Production.json as an object: set or remove "Section:Key" values, keeping everything else in the file.
function Set-Setting($Settings, [string]$Path, $Value) {
    $parts = @($Path -split ':')
    $o = $Settings
    # Every part but the last is a section (0..-1 would count down in PowerShell, so a one-part name skips the loop).
    foreach ($p in $parts | Select-Object -SkipLast 1) {
        if (-not $o.PSObject.Properties[$p]) { $o | Add-Member -NotePropertyName $p -NotePropertyValue ([pscustomobject]@{}) }
        $o = $o.$p
    }
    $last = $parts[-1]
    if ($o.PSObject.Properties[$last]) { $o.$last = $Value } else { $o | Add-Member -NotePropertyName $last -NotePropertyValue $Value }
}

function Remove-Setting($Settings, [string]$Path) {
    $parts = @($Path -split ':')
    $o = $Settings
    foreach ($p in $parts | Select-Object -SkipLast 1) { if (-not $o.PSObject.Properties[$p]) { return }; $o = $o.$p }
    $o.PSObject.Properties.Remove($parts[-1])
}

function Save-AppSettings($Settings, [string]$InstallDir) {
    $f = Join-Path $InstallDir 'appsettings.Production.json'
    $Settings | ConvertTo-Json -Depth 6 | Set-Content $f -Encoding UTF8
    Set-PrivateAcl $f -ServiceRead
}
