<#
.SYNOPSIS
  Builds the Restaurant ERP for installation on the restaurant's own Windows PC or server.

.DESCRIPTION
  Builds the React app to be served by the API from the same address, publishes the .NET API as a self-contained
  Windows x64 app (the PC needs no .NET install), puts the web app in its wwwroot folder and adds the deploy scripts.
  Copy the output folder to the restaurant PC and run deploy\install-service.ps1 there.
  (For a server on the internet with online ordering, use the Docker setup in DEPLOYMENT.md instead.)

.EXAMPLE
  .\deploy\publish.ps1
  .\deploy\publish.ps1 -Output D:\Release\RestaurantErp
#>
param(
    [string]$Output = (Join-Path $PSScriptRoot '..\release\RestaurantErp'),
    # Use the node_modules already installed (for a quick rebuild on a developer machine).
    [switch]$SkipInstall
)
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$Output = [IO.Path]::GetFullPath($Output)
# The web app is built beside the package, not into the repository's dist folder.
$web = "$Output-web"

Write-Host "1/4 Building the web app..." -ForegroundColor Cyan
Push-Location $root
$saved = @{ base = $env:VITE_BASE_PATH; api = $env:VITE_API_BASE_URL }
try {
    if (-not $SkipInstall) {
        npm ci --no-audit --no-fund
        if ($LASTEXITCODE) { throw "npm ci failed" }
    }
    # Served from the root of the API's own address, and calling the API on that same address.
    $env:VITE_BASE_PATH = '/'
    $env:VITE_API_BASE_URL = '/'
    npm run build -- --outDir $web --emptyOutDir
    if ($LASTEXITCODE) { throw "The web app did not build" }
} finally {
    $env:VITE_BASE_PATH = $saved.base; $env:VITE_API_BASE_URL = $saved.api
    Pop-Location
}

Write-Host "2/4 Publishing the API to $Output ..." -ForegroundColor Cyan
if (Test-Path $Output) { Remove-Item $Output -Recurse -Force }
dotnet publish (Join-Path $root 'backend\src\Ecommerce.Api\Ecommerce.Api.csproj') -c Release -r win-x64 --self-contained true -p:PublishSingleFile=false -o $Output
if ($LASTEXITCODE) { throw "dotnet publish failed" }

Write-Host "3/4 Adding the web app..." -ForegroundColor Cyan
$www = Join-Path $Output 'wwwroot'
New-Item -ItemType Directory -Force $www | Out-Null
Copy-Item (Join-Path $web '*') $www -Recurse -Force
Remove-Item $web -Recurse -Force
# Development settings and secrets never ship.
Remove-Item (Join-Path $Output 'appsettings.Development.json') -ErrorAction SilentlyContinue
Remove-Item (Join-Path $Output 'App_Data') -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "4/4 Adding the deploy scripts..." -ForegroundColor Cyan
$dep = Join-Path $Output 'deploy'
New-Item -ItemType Directory -Force $dep | Out-Null
Get-ChildItem $PSScriptRoot -Filter *.ps1 | Where-Object Name -ne 'publish.ps1' | Copy-Item -Destination $dep
Copy-Item (Join-Path $root 'docs\WINDOWS_INSTALL.md') $Output -ErrorAction SilentlyContinue

$version = (Get-Date -Format 'yyyy.MM.dd.HHmm')
Set-Content (Join-Path $Output 'version.txt') $version
$size = (Get-ChildItem $Output -Recurse | Measure-Object Length -Sum).Sum / 1MB
Write-Host ("Done: {0} ({1:N0} MB), version {2}" -f $Output, $size, $version) -ForegroundColor Green
Write-Host "Copy this folder to the restaurant PC and run, as Administrator:  deploy\install-service.ps1 -CreateDatabase"
