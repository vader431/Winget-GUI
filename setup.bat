@echo off
setlocal enabledelayedexpansion

echo ============================================================
echo   Winget Package Installer GUI - Initial Setup
echo ============================================================
echo.

:: 1. Check for Node.js
echo [1/4] Checking for Node.js and npm...
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js v18 or newer from https://nodejs.org or run:
    echo   winget install OpenJS.NodeJS.LTS
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do set NODE_VERSION=%%v
for /f "tokens=*" %%v in ('npm -v') do set NPM_VERSION=%%v
echo  - Found Node.js: %NODE_VERSION%
echo  - Found npm:     v%NPM_VERSION%
echo.

:: 2. Check for Rust / Cargo (Required for Tauri desktop build)
echo [2/4] Checking for Rust and Cargo...
where cargo >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [WARNING] Cargo ^(Rust^) was not found in PATH.
    echo Node dependencies can still be installed for web mode,
    echo but building the native Tauri desktop app requires Rust.
    echo To install Rust, run:
    echo   winget install Rustlang.Rustup
    echo.
) else (
    for /f "tokens=*" %%v in ('cargo -V') do set CARGO_VERSION=%%v
    echo  - Found Cargo: !CARGO_VERSION!
)
echo.

:: 3. Install Node.js Dependencies
echo [3/4] Installing npm dependencies...
call npm install
if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] 'npm install' failed with exit code %ERRORLEVEL%.
    pause
    exit /b %ERRORLEVEL%
)
echo  - Dependencies installed successfully.
echo.

:: 4. Verify / Initialize Tauri
echo [4/4] Checking Tauri desktop integration...
if not exist "src-tauri\tauri.conf.json" (
    echo  - Initializing Tauri project structure...
    call npx tauri init
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] 'npx tauri init' failed.
        pause
        exit /b %ERRORLEVEL%
    )
) else (
    echo  - Tauri project already configured ^(src-tauri\tauri.conf.json found^).
)
echo.

echo ============================================================
echo   Setup Complete!
echo ============================================================
echo.
echo Next steps:
echo   - Run web dev server:       npm run dev
echo   - Run desktop dev mode:     npm run tauri:dev
echo   - Build native desktop app: npm run tauri:build
echo.
pause
