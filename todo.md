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
- [x] **MSI & Process Lock Remediation**: Automated detection, human-readable hex error translation (`0x8A150049` for Epic Games Launcher, `0x8A150057` for FFmpeg), and 1-click conflicting process termination (`taskkill`) + retry.
- [x] **Tauri v2 Native Desktop Application (`src-tauri`)**: Standalone native Windows desktop executable (`.exe` / `.msi`) using Rust IPC commands (`check_system_status`, `scan_winget_updates`, `execute_winget_stream`, `kill_conflicting_process`).

---

## 🚧 In Progress & Short-Term Backlog (v1.1.0)

- [ ] **Winget Search API Integration**: Query live `winget search` directly from the "Add Custom Package" modal when running on a Windows host or Tauri desktop runtime.
- [ ] **Scheduled Update Checks**: Optional background timer / Windows Task Scheduler integration to notify users when new `winget upgrade` packages are available.
- [ ] **Package Pinning (`winget pin`)**: Allow users to pin specific application versions in the Updates tab so they are excluded from bulk upgrades.
- [ ] **Multi-Profile Catalog Presets**: Built-in profile switcher (e.g., *Developer Workstation*, *Gaming Rig*, *Minimal Essentials*, *Media Studio*).

---

## 🔮 Future Enhancements (v1.2.0+)

- [ ] **Uninstall Tab (`winget uninstall`)**: Scan installed system packages and support batch silent uninstallation.
- [ ] **System Restore Point Creation**: Optional pre-install hook to create a Windows System Restore Point before running large batch installations or upgrades.
- [ ] **Winget Configure (`.winget` DSC) Export**: Export selected packages and system settings as a WinGet Configuration YAML file (`configuration.winget`).
- [ ] **Dark / Light / System Theme Switcher**: Customizable UI themes while preserving high-contrast readability.
- [ ] **Checksum & Installer Log Inspection**: Direct viewer for `%LOCALAPPDATA%\Packages\Microsoft.DesktopAppInstaller_8wekyb3d8bbwe\LocalState\DiagOutputDir` logs when an installer fails.
