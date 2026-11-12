@echo off
setlocal enabledelayedexpansion

echo ============================================================
echo   Winget Package Installer GUI - Native Desktop Build
echo ============================================================
echo.

:: 1. Check for Node.js
echo [1/4] Checking Node.js environment...
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js v18 or newer: winget install OpenJS.NodeJS.LTS
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do set NODE_VERSION=%%v
for /f "tokens=*" %%v in ('npm -v') do set NPM_VERSION=%%v
echo  - Node.js: %NODE_VERSION%
echo  - npm:     v%NPM_VERSION%
echo.

:: 2. Check for Rust / Cargo (Required)
echo [2/4] Checking Rust compilation tools...
where cargo >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Cargo ^(Rust^) is not installed or not in PATH.
    echo Building the native desktop executable requires the Rust toolchain.
    echo Please install Rust by running:
    echo   winget install Rustlang.Rustup
    echo Then restart your terminal window.
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%v in ('cargo -V') do set CARGO_VERSION=%%v
for /f "tokens=*" %%v in ('rustc -V') do set RUSTC_VERSION=%%v
echo  - Cargo: !CARGO_VERSION!
echo  - Rustc: !RUSTC_VERSION!
echo.

:: 3. Verify Dependencies
echo [3/4] Verifying node dependencies...
if not exist "node_modules\" (
    echo  - node_modules not found. Running npm install...
    call npm install
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] npm install failed with exit code %ERRORLEVEL%.
        pause
        exit /b %ERRORLEVEL%
    )
) else (
    echo  - Node dependencies are already installed.
)
echo.

:: 4. Build Native Tauri Desktop Application
echo [4/4] Compiling native release build with Tauri (v1.1.0)...
echo  - Cleaning cached executable resource table so new app icon is embedded...
cargo clean -p winget-gui --release --manifest-path src-tauri\Cargo.toml >nul 2>&1
echo  - Compiling Vite frontend assets and producing optimized Rust release binaries...
echo  - Please wait, this may take a couple of minutes...
echo.

call npm run tauri:build
if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Desktop build failed with exit code %ERRORLEVEL%.
    pause
    exit /b %ERRORLEVEL%
)

:: Refresh Windows Explorer icon cache so desktop & taskbar show the new 3D icon immediately
ie4uinit.exe -show >nul 2>&1
ie4uinit.exe -ClearIconCache >nul 2>&1

echo.
echo ============================================================
echo   Build Completed Successfully! (v1.1.0)
echo ============================================================
echo.

set BUNDLE_NSIS=src-tauri\target\release\bundle\nsis
set BUNDLE_MSI=src-tauri\target\release\bundle\msi
set STANDALONE_EXE=src-tauri\target\release\winget-gui.exe

if exist "!STANDALONE_EXE!" (
    echo [Standalone Portable Executable]
    echo   !STANDALONE_EXE!
    echo.
)

if exist "!BUNDLE_NSIS!" (
    echo [Windows NSIS Installer]
    for %%f in ("!BUNDLE_NSIS!\*.exe") do (
        echo   %%~ff
    )
    echo.
)

if exist "!BUNDLE_MSI!" (
    echo [Windows MSI Package]
    for %%f in ("!BUNDLE_MSI!\*.msi") do (
        echo   %%~ff
    )
    echo.
)

set /p OPEN_DIR="Open installer folder in File Explorer? [Y/N] (default Y): "
if /i "!OPEN_DIR!"=="" set OPEN_DIR=Y
if /i "!OPEN_DIR!"=="Y" (
    if exist "!BUNDLE_NSIS!" (
        explorer.exe "!BUNDLE_NSIS!"
    ) else if exist "!BUNDLE_MSI!" (
        explorer.exe "!BUNDLE_MSI!"
    ) else (
        explorer.exe "src-tauri\target\release"
    )
)

echo.
pause
