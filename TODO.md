# Winget Package Manager — Project Roadmap & To-Do List 📋

[![Version](https://img.shields.io/badge/Version-1.1.0-informational.svg)](package.json)

This document tracks completed milestones, active engineering tasks, and planned enhancements for **Winget Package Manager**.

---

## ✅ Completed Milestones (v1.0.0 – v1.1.0)

- [x] **Core Package Catalog (`packages.json` & `public/packages.schema.json`)**: Curated 37+ essential Windows applications across 6 categories with formal Draft-07 JSON Schema validation (`ajv-cli` & `Test-Json`).
- [x] **Headless PowerShell CLI (`Winget-Install-Packages.ps1`)**: Unattended batch installer with `-DryRun`, `-Interactive`, `-LogPath`, and `-ConfigFile` parameters.
- [x] **Native WinForms GUI (`Winget-Install-Packages-GUI.ps1`)**: Asynchronous Windows Forms application with official app icon, Install and Updates tabs, dual progress bars, and real-time log output.
- [x] **Full-Stack Web & Express GUI**: Modern React 19 + TypeScript + Tailwind CSS interface backed by live `winget` process streaming (`server.ts`).
- [x] **Category Accordion Grouping**: Collapsible category accordions in the Install tab with per-category selection counters and bulk select/deselect controls.
- [x] **Multi-Profile Catalog Presets (`PresetSelector.tsx` & `presets.ts`)**: Built-in 1-click profile switcher (*Full Catalog*, *Developer Workstation*, *Gaming Rig*, *Media & Creation Studio*, *Minimal Essentials*) plus custom user-saved presets persisted in `localStorage`.
- [x] **Live Winget Search API Integration (`winget search`)**: Real-time querying of the 10,000+ package Winget repository directly inside the "Add Custom Package" modal via both Express (`/api/winget/search`) and Tauri Rust IPC (`search_winget_packages`).
- [x] **Scrollable Live Log Output**: Fixed-height, auto-scrolling diagnostic terminal with severity filtering, search, copy, and `.log` export.
- [x] **Custom Package Autocomplete**: Live suggestions and instant search autocomplete when adding custom Winget or Microsoft Store packages.
- [x] **Persistent Catalog State (`localStorage`)**: Automatic saving and restoration of added, removed, and toggled packages across reloads, plus 1-click default catalog restore.
- [x] **Visual Progress Telemetry**: Integrated Recharts circular progress gauge alongside dual linear progress bars in `ProgressSection`.
- [x] **Global Keyboard Shortcuts**: Quick navigation and workflow hotkeys (`Ctrl+S` for start, `Ctrl+F` for scan, `Ctrl+R` for reset, `Ctrl+1/2/3` for tab switching, `Esc` for modals).
- [x] **Uninstall Tab & Live Execution (`winget uninstall`)**: Scans Winget-managed installed packages (`winget list --source winget --accept-source-agreements`), single-click or batch uninstallation, and exportable `Winget-Uninstall-Packages.ps1` script generation.
- [x] **1-Click Windows Setup & Build Scripts (`setup.bat` & `build.bat`)**: Automated environment validation, dependency installation, Cargo resource cache refresh, and native Tauri `.exe` / `.msi` compilation with Windows Explorer icon cache reload (`ie4uinit.exe`).
- [x] **GitHub CI/CD Automation Workflows**: Unified pipeline (`main.yml`), continuous integration (`ci.yml`), and automated multi-asset GitHub Releases (`release.yml`).
- [x] **MSI & Process Lock Remediation**: Automated detection, human-readable hex error translation (`0x8A150049` for Epic Games Launcher, `0x8A150057` for FFmpeg), and 1-click conflicting process termination (`taskkill`) + retry.
- [x] **Tauri v2 Native Desktop Application (`src-tauri`)**: Standalone native Windows desktop executable (`.exe` / `.msi`) using Rust IPC commands (`check_system_status`, `scan_winget_updates`, `scan_winget_installed`, `search_winget_packages`, `execute_winget_stream`, `kill_conflicting_process`).
- [x] **Official 3D Brand App Icon**: Transparent 32-bit RGBA Fluent Blue 3D isometric package cube icon deployed across Tauri desktop icons (`src-tauri/icons/icon.ico`, `icon.png`, `32x32.png`, `128x128.png`, `128x128@2x.png`, `Square*Logo.png`), runtime window setup hook, WinForms GUI window icon, and web assets (`/public/app-icon.png`, `/public/app-icon.svg`, `/public/favicon.ico`).
- [x] **Run as Admin Elevation & `0x80073D28` Diagnostics**: Live Administrator status detection, UAC elevation button (`relaunch_as_admin` in Tauri, `/api/system/elevate` in Express), and expanded Windows/MSIX error code translations.
- [x] **Package Pinning (`winget pin`)**: Pin/unpin applications in the Updates tab to exclude them from bulk upgrades.
- [x] **WinGet Configure (`.winget` DSC) Export**: Generate and download `configuration.winget` YAML from the Script Preview modal.
- [x] **Dark / Light / System Theme Switcher & Toast Notifications**: Persistent theme switching in the header and non-intrusive toast notifications.
- [x] **Desktop Installer Build Script (`build-installers.ps1`)**: PowerShell script to build and collect `.exe`, NSIS, and `.msi` installers into `dist-installers/`.

---

## 🚧 In Progress & Short-Term Backlog (v1.2.0)

- [ ] **Scheduled Update Checks**: Optional background timer / Windows Task Scheduler integration to notify users when new `winget upgrade` packages are available.
- [ ] **System Restore Point Creation**: Optional pre-install hook to create a Windows System Restore Point before running large batch installations or upgrades.

---

## 🔮 Future Enhancements (v1.3.0+)

- [ ] **Checksum & Installer Log Inspection**: Direct viewer for `%LOCALAPPDATA%\Packages\Microsoft.DesktopAppInstaller_8wekyb3d8bbwe\LocalState\DiagOutputDir` logs when an installer fails.
