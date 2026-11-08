# Winget Package Manager — Project Roadmap & To-Do List 📋

[![Version](https://img.shields.io/badge/Version-1.0.0-informational.svg)](package.json)

This document tracks completed milestones, active engineering tasks, and planned enhancements for **Winget Package Manager**.

---

## ✅ Completed Milestones (v1.0.0)

- [x] **Core Package Catalog (`packages.json`)**: Curated 37+ essential Windows applications across 6 categories (Development & AI, Browsers & Internet, System Utilities, Media & Creation, Gaming & Launchers, AI Assistants).
- [x] **Headless PowerShell CLI (`Winget-Install-Packages.ps1`)**: Unattended batch installer with `-DryRun`, `-Interactive`, `-LogPath`, and `-ConfigFile` parameters.
- [x] **Native WinForms GUI (`Winget-Install-Packages-GUI.ps1`)**: Asynchronous Windows Forms application with Install and Updates tabs, dual progress bars, and real-time log output.
- [x] **Full-Stack Web & Express GUI**: Modern React 19 + TypeScript + Tailwind CSS interface backed by live `winget` process streaming (`server.ts`).
- [x] **Category Accordion Grouping**: Collapsible category accordions in the Install tab with per-category selection counters and bulk select/deselect controls.
- [x] **Scrollable Live Log Output**: Fixed-height, auto-scrolling diagnostic terminal with severity filtering, search, copy, and `.log` export.
- [x] **Custom Package Autocomplete**: Live suggestions and instant search autocomplete when adding custom Winget or Microsoft Store packages.
- [x] **Persistent Catalog State (`localStorage`)**: Automatic saving and restoration of added, removed, and toggled packages across reloads, plus 1-click default catalog restore.
- [x] **Visual Progress Telemetry**: Integrated Recharts circular progress gauge alongside dual linear progress bars in `ProgressSection`.
- [x] **Global Keyboard Shortcuts**: Quick navigation and workflow hotkeys (`Ctrl+S` for start, `Ctrl+F` for scan, `Ctrl+R` for reset, `Ctrl+1/2/3` for tab switching, `Esc` for modals).
- [x] **Uninstall Tab & Live Execution (`winget uninstall`)**: Scan installed system packages via `winget list --source winget` (showing verified winget-managed software only), single-click or batch uninstallation, and exportable `Winget-Uninstall-Packages.ps1` script generation.
- [x] **GitHub CI/CD Automation Workflows**: Automated linting, Vite build, PowerShell AST syntax verification, `packages.json` validation (`ci.yml`), and automated multi-asset GitHub Releases (`release.yml`).
- [x] **MSI & Process Lock Remediation**: Automated detection, human-readable hex error translation (`0x8A150049` for Epic Games Launcher, `0x8A150057` for FFmpeg), and 1-click conflicting process termination (`taskkill`) + retry.
- [x] **Tauri v2 Native Desktop Application (`src-tauri`)**: Standalone native Windows desktop executable (`.exe` / `.msi`) using Rust IPC commands (`check_system_status`, `scan_winget_updates`, `scan_winget_installed`, `execute_winget_stream`, `kill_conflicting_process`).
- [x] **Asynchronous Execution & UI Responsiveness**: Offloaded all blocking winget child processes to worker thread pools in Tauri (`spawn_blocking`) with active PID tracking and native task cancellation (`cancel_winget_execution`), preventing Windows DWM "(Not Responding)" states.
- [x] **One-Click Automation Scripts (`setup.bat`, `build.bat`)**: Ready-to-run Windows batch scripts for prerequisite validation (Node.js, Cargo/Rust), automated dependency resolution, and release builds producing standalone `.exe`, NSIS installer, and MSI bundles.
- [x] **Multi-Profile Catalog Presets**: Curated profile switcher (*Developer Workstation*, *Gaming Rig*, *Media & Creation*, *Minimal Essentials*, *Full Catalog*) plus custom profile creation, active preset indicators, and localStorage persistence.
- [x] **Winget Search API Integration**: Query live `winget search` directly from the "Add Custom Package" modal across both Windows Express host and Tauri desktop runtime (`search_winget_packages`), with live tabular parsing, 1-click autofill, and direct addition to the catalog.

---

## 🚧 In Progress & Short-Term Backlog (v1.1.0)

- [ ] **Scheduled Update Checks**: Optional background timer / Windows Task Scheduler integration to notify users when new `winget upgrade` packages are available.
- [ ] **Package Pinning (`winget pin`)**: Allow users to pin specific application versions in the Updates tab so they are excluded from bulk upgrades.

---

## 🔮 Future Enhancements (v1.2.0+)

- [ ] **System Restore Point Creation**: Optional pre-install hook to create a Windows System Restore Point before running large batch installations or upgrades.
- [ ] **Winget Configure (`.winget` DSC) Export**: Export selected packages and system settings as a WinGet Configuration YAML file (`configuration.winget`).
- [ ] **Dark / Light / System Theme Switcher**: Customizable UI themes while preserving high-contrast readability.
- [ ] **Checksum & Installer Log Inspection**: Direct viewer for `%LOCALAPPDATA%\Packages\Microsoft.DesktopAppInstaller_8wekyb3d8bbwe\LocalState\DiagOutputDir` logs when an installer fails.
