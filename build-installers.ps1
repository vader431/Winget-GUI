<#
.SYNOPSIS
    Builds native Windows desktop installers (.exe, NSIS setup, MSI) for Winget Package Manager.

.DESCRIPTION
    Validates Node.js and Rust/Cargo prerequisites, installs npm dependencies if missing,
    runs `npm run tauri:build`, and collects the resulting installers into `.\dist-installers\`.

.PARAMETER Bundles
    Tauri bundle targets to build: 'all' (default), 'nsis', or 'msi'.

.PARAMETER OutputDir
    Directory where built installers are copied. Defaults to '.\dist-installers'.

.EXAMPLE
    .\build-installers.ps1
    .\build-installers.ps1 -Bundles nsis
#>
[CmdletBinding()]
param(
    [ValidateSet('all', 'nsis', 'msi')]
    [string]$Bundles = 'all',
    [string]$OutputDir = '.\dist-installers'
)

$ErrorActionPreference = 'Stop'

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Winget Package Manager - Desktop Installer Builder" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Check Node.js & npm
if (-not (Get-Command -Name 'node' -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js is not installed or not in PATH. Install with: winget install OpenJS.NodeJS.LTS"
    exit 1
}
if (-not (Get-Command -Name 'npm' -ErrorAction SilentlyContinue)) {
    Write-Error "npm is not installed or not in PATH."
    exit 1
}

# 2. Check Rust / Cargo
if (-not (Get-Command -Name 'cargo' -ErrorAction SilentlyContinue)) {
    Write-Error "Rust/Cargo is not installed or not in PATH. Install with: winget install Rustlang.Rustup"
    exit 1
}

Write-Host "[1/4] Environment verified:" -ForegroundColor Green
Write-Host "  - Node.js : $(node -v)"
Write-Host "  - npm     : v$(npm -v)"
Write-Host "  - Cargo   : $(cargo -V)"
Write-Host ""

# 3. Install npm dependencies if needed
if (-not (Test-Path '.\node_modules')) {
    Write-Host "[2/4] Installing npm dependencies..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} else {
    Write-Host "[2/4] npm dependencies already installed." -ForegroundColor Green
}
Write-Host ""

# 4. Build Tauri Desktop App & Installers
Write-Host "[3/4] Building Tauri v2 desktop installers (bundles: $Bundles)..." -ForegroundColor Cyan
if ($Bundles -eq 'all') {
    npm run tauri:build
} else {
    npx tauri build --bundles $Bundles
}
if ($LASTEXITCODE -ne 0) {
    Write-Error "Tauri build failed with exit code $LASTEXITCODE."
    exit $LASTEXITCODE
}
Write-Host ""

# 5. Collect artifacts
Write-Host "[4/4] Collecting built installers into '$OutputDir'..." -ForegroundColor Cyan
if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$artifacts = @()
$standaloneExe = '.\src-tauri\target\release\winget-gui.exe'
if (Test-Path $standaloneExe) {
    $artifacts += Get-Item $standaloneExe
}

$bundleRoot = '.\src-tauri\target\release\bundle'
if (Test-Path $bundleRoot) {
    $artifacts += Get-ChildItem -Path $bundleRoot -Recurse -Include *.exe, *.msi
}

if ($artifacts.Count -eq 0) {
    Write-Warning "No installer artifacts found under src-tauri\target\release."
    exit 0
}

foreach ($file in $artifacts) {
    $dest = Join-Path $OutputDir $file.Name
    Copy-Item -Path $file.FullName -Destination $dest -Force
    $sizeMb = [math]::Round($file.Length / 1MB, 2)
    Write-Host "  [OK] $($file.Name) ($sizeMb MB)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Done! Installers are ready in: $((Resolve-Path $OutputDir).Path)" -ForegroundColor Cyan
