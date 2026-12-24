#Requires -RunAsAdministrator
<#
.SYNOPSIS
  Removes the Restaurant ERP Windows service, its firewall rule and the scheduled backup.

.DESCRIPTION
  The database, the backups and the folder (settings, keys, logs) are kept, so reinstalling picks up where you left off.
  To remove them as well, delete the folder and drop the database yourself after taking a last backup.
#>
param([string]$InstallDir = 'C:\RestaurantErp')
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\common.ps1"

$svc = Get-Service $ServiceName -ErrorAction SilentlyContinue
if ($svc) {
    if ($svc.Status -ne 'Stopped') {
        Write-Step "Stopping the service"
        Stop-Service $ServiceName -Force
        $svc.WaitForStatus('Stopped', [TimeSpan]::FromSeconds(60))
    }
    Write-Step "Removing the service"
    & sc.exe delete $ServiceName | Out-Null
} else {
    Write-Host "The $ServiceName service is not installed."
}

Get-NetFirewallRule -DisplayName 'Restaurant ERP (TCP *' -ErrorAction SilentlyContinue | ForEach-Object {
    Write-Step "Removing firewall rule '$($_.DisplayName)'"
    Remove-NetFirewallRule -Name $_.Name
}
if (Get-ScheduledTask -TaskName 'RestaurantErp nightly backup' -ErrorAction SilentlyContinue) {
    Write-Step "Removing the scheduled backup"
    Unregister-ScheduledTask -TaskName 'RestaurantErp nightly backup' -Confirm:$false
}

Write-Host ""
Write-Host "Removed. Kept: the database, $InstallDir (settings, keys, logs) and $InstallDir\backups." -ForegroundColor Green
