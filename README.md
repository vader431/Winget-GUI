# Winget Package Manager 🚀

[![Version](https://img.shields.io/badge/Version-1.0.0-informational.svg)](package.json)
[![PowerShell](https://img.shields.io/badge/PowerShell-5.1%20%7C%207%2B-blue.svg?logo=powershell)](https://github.com/PowerShell/PowerShell)
[![Tauri](https://img.shields.io/badge/Tauri-v2.0-FFC131.svg?logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6.svg?logo=windows)](https://www.microsoft.com/windows)
[![Package Manager](https://img.shields.io/badge/Manager-winget-4D90FE.svg)](https://learn.microsoft.com/windows/package-manager/winget/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A comprehensive automation toolset and desktop application for batch installing and updating software on Windows machines using the official **Windows Package Manager** (`winget`). Includes a **React + Tauri v2 Native Desktop GUI**, a **Full-Stack Web Interface**, a **Windows Forms GUI**, and a headless **PowerShell CLI batch installer**.

---

## 📑 Table of Contents

- [Features](#-features)
- [Prerequisites](#-prerequisites)
- [Project Structure](#-project-structure)
- [Quick Start & Usage](#-quick-start--usage)
  - [1. Web & Express Live Interface](#1-web--express-live-interface)
  - [2. Tauri v2 Standalone Desktop App](#2-tauri-v2-standalone-desktop-app)
  - [3. CLI Batch Installer](#3-cli-batch-installer)
  - [4. Windows Forms GUI](#4-windows-forms-gui)
- [GUI Interface Overview](#-gui-interface-overview)
- [Configuring Packages (`packages.json`)](#-configuring-packages-packagesjson)
  - [Schema Definition](#schema-definition)
  - [Adding New Packages](#adding-new-packages)
- [Current Package Catalog](#-current-package-catalog)
- [Architecture & Design](#-architecture--design)
- [Troubleshooting & Exit Code Remediation](#-troubleshooting--exit-code-remediation)
- [Roadmap & To-Do](#-roadmap--to-do)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

- ⚡ **Live Unattended Execution**: Installs and upgrades curated software silently with `--silent`, `--accept-package-agreements`, `--accept-source-agreements`, and `--force` support.
- 🖥️ **Modern Interactive GUI (Web & Tauri v2 Desktop)**:
  - **Accordion Category Grouping**: Organizes packages by category (*Development & AI*, *Browsers & Internet*, *System Utilities*, *Media & Creation*, *Gaming & Launchers*, *AI Assistants*) with per-category counters and bulk toggles.
  - **Custom Package Autocomplete**: Built-in search suggestions and instant autocomplete when adding custom Winget or Microsoft Store packages.
  - **Automatic Persistence**: Saves custom package additions, removals, and checkbox selections automatically to `localStorage` with 1-click default catalog restoration.
  - **Updates Tab**: One-click scan for out-of-date software (`winget upgrade --include-unknown`), version comparison (Installed vs. Available), and targeted upgrades.
  - **Visual Progress Telemetry**: Integrated Recharts circular progress gauge alongside overall percentage and active task marquee bars, plus a fixed-height scrollable live log viewer.
  - **Smart Conflict & Exit Code Remediation**: Translates Winget hex exit codes (`0x8A150049` / `2316632137` MSI failure, `0x8A150057` / `2316632151` file in use) and automatically terminates conflicting background processes (e.g., `EpicGamesLauncher.exe`, `ffmpeg.exe`) before retrying.
- 📦 **Multi-Source Support**: Native support for standard community manifests (`winget`) and Microsoft Store apps (`msstore`).
- 🔄 **Cross-Version PowerShell Support**: CLI and WinForms scripts are compatible with both **Windows PowerShell 5.1** and **PowerShell 7+ (`pwsh`)**.

---

## 📋 Prerequisites

Before running the tools, ensure your system meets the following requirements:

1. **Operating System**: Windows 10 (version 1809 or later) or Windows 11.
2. **Windows Package Manager (`winget`)**:
   - Pre-installed on Windows 11 and modern builds of Windows 10 via the **App Installer** package.
   - Verify availability by running:
     ```powershell
     winget --version
     ```
   - If missing, install **App Installer** from the [Microsoft Store](https://apps.microsoft.com/detail/9nblggh4nns1) or download the latest release from [winget-cli GitHub Releases](https://github.com/microsoft/winget-cli/releases).
3. **Node.js & Rust (Optional — for Web / Tauri Desktop App)**:
   - Node.js 18+ for the web interface (`npm run dev`).
   - Rust toolchain (`winget install Rustlang.Rustup`) for compiling the standalone Tauri v2 desktop executable (`npm run tauri:build`).
4. **PowerShell**:
   - Windows PowerShell 5.1 or [PowerShell 7+](https://github.com/PowerShell/PowerShell/releases).

---

## 📂 Project Structure

```
Winget-Install-Packages/
├── packages.json                   # External package catalog (JSON format)
├── Winget-Install-Packages.ps1     # Headless PowerShell CLI batch installer
├── Winget-Install-Packages-GUI.ps1 # Asynchronous WinForms GUI application
├── server.ts                       # Express + Vite live backend for winget streaming
├── src/                            # React 19 + TypeScript frontend source
│   ├── App.tsx                     # Main state, persistence, and execution controller
│   ├── components/                 # Header, InstallTab, UpdatesTab, ProgressSection, LogViewer, Modals
│   ├── data/packages.ts            # Default curated catalog & autocomplete suggestions
│   └── utils/                      # Winget stream client, Tauri bridge, & exit code translator
├── src-tauri/                      # Tauri v2 native Rust desktop backend
│   ├── Cargo.toml                  # Rust crate manifest (winget_gui_lib)
│   ├── tauri.conf.json             # Tauri window and bundler configuration
│   └── src/                        # Native Rust commands (lib.rs, main.rs)
├── todo.md                         # Project roadmap, completed milestones, and backlog
├── AGENTS.md                       # Agent instructions and workspace documentation
└── README.md                       # Project documentation
```

---

## 🚀 Quick Start & Usage

### 1. Web & Express Live Interface

```bash
# Install dependencies
npm install

# Start the live full-stack server on http://localhost:3000
npm run dev
```

### 2. Tauri v2 Standalone Desktop App

Build or launch the native Windows desktop application (`.exe` / `.msi`) powered by Rust and WebView2:

```bash
# Launch desktop app in development mode
npm run tauri:dev

# Build production Windows installer (.msi / .exe)
npm run tauri:build
```

### 3. CLI Batch Installer

The CLI script is ideal for new system setups, cloud images, or unattended provisioning.

```powershell
# Standard unattended installation
pwsh -ExecutionPolicy Bypass -File .\Winget-Install-Packages.ps1

# Dry-run simulation (no changes made)
pwsh -ExecutionPolicy Bypass -File .\Winget-Install-Packages.ps1 -DryRun

# Interactive package selection with persistent file logging
pwsh -ExecutionPolicy Bypass -File .\Winget-Install-Packages.ps1 -Interactive -LogPath .\logs\install.log

# Custom package list
pwsh -ExecutionPolicy Bypass -File .\Winget-Install-Packages.ps1 -ConfigFile .\my-packages.json
```

### 4. Windows Forms GUI

```powershell
# Launch with Windows PowerShell 5.1 or PowerShell 7+
powershell -ExecutionPolicy Bypass -File .\Winget-Install-Packages-GUI.ps1
```

---

## 🖼️ GUI Interface Overview

The **Winget Package Manager** (`v1.0.0`) interface features a dual-pane layout with category accordions, a scrollable real-time log terminal, and a Recharts circular progress gauge:

```
+-----------------------------------------------------------------------------------+
|  Winget Package Manager [v1.0.0] [Live System]      [Desktop App] [View Script]   |
+-----------------------------------------------------------------------------------+
|  [ Install Packages (37) ]   [ Available Updates ]                                |
| +--------------------------------------------------+ +--------------------------+ |
| | ▼ Development & AI (10/10)         [Deselect All]| | Activity & Log Output    | |
| |   [x] Git                Git.Git           Ready | | [10:14:02] Initialized   | |
| |   [x] VSCode             Microsoft.VSCode  Ready | | [10:14:05] Installing... | |
| | ▼ System Utilities (8/8)           [Deselect All]| | [10:14:15] [SUCCESS] Git | |
| |   [x] 7-Zip              7zip.7zip         Ready | |                          | |
| +--------------------------------------------------+ +--------------------------+ |
|-----------------------------------------------------------------------------------|
|  ( 20% )  Overall progress: 3 of 15 (20%)  [========----------------------------] |
|   3/15    Current task: Installing Git.Git [||||||||||||||||||||||||||||||||||||] |
|  Status: Installing 3 of 15: Git...                               [ Cancel Task ] |
|  [ Start Install ] [ Scan Updates ] [ Select All ] [ Clear ]     [ Reset Status ] |
+-----------------------------------------------------------------------------------+
```

---

## ⚙️ Configuring Packages (`packages.json`)

Package manifests are maintained in [`packages.json`](packages.json) and synchronized across the Web/Tauri catalog and PowerShell scripts.

### Schema Definition

```json
{
  "packages": [
    {
      "id": "Vendor.PackageName",
      "name": "Display Name"
    },
    {
      "id": "9XXXXXXXXXXX",
      "name": "Store App Name",
      "source": "msstore"
    }
  ]
}
```

- **`id`** *(string, required)*: The unique winget package identifier (e.g., `Git.Git`) or Microsoft Store 12-character ID (e.g., `9PLM9XGG6VKS`).
- **`name`** *(string, required)*: User-friendly label displayed in the GUI and log outputs.
- **`source`** *(string, optional)*: Set to `"msstore"` for Microsoft Store apps. Omit for standard `winget` repository entries.

### Adding New Packages

1. Use the **Add Custom Package** button in the GUI (with built-in autocomplete suggestions) or verify in terminal:
   ```powershell
   winget search "<Package Name>"
   winget show --id "<Package.ID>"
   ```
2. Export your updated catalog via **Export JSON** (`packages.json`) or generate a standalone PowerShell script via **View Script**.

---

## 📦 Current Package Catalog

The default catalog includes 37 curated tools spanning 6 categories:

| Category | Applications |
|---|---|
| **Development & AI** | Git, GitHub Desktop, GitKraken, VSCode, PowerShell, Ollama, LM Studio, Claude, AntigravityIDE, Unsloth |
| **Browsers & Internet** | Google Chrome, Mozilla Firefox, qBittorrent, WinSCP |
| **System Utilities** | 7-Zip, Everything, CrystalDiskInfo, HWiNFO, FastFetch, NTLite, PowerToys, Xbox Accessories |
| **Media & Creation** | VLC / MPC-HC, HandBrake, HandBrakeCLI, MediaInfo, MKVToolNix, SubtitleEdit, Notepad++, Foxit Reader |
| **Gaming & Launchers** | Steam, Battle.net, EA app, Epic Games Launcher, GOG Galaxy, Ubisoft Connect |
| **AI Assistants** | ChatGPT (MS Store), Claude |

---

## 🏗️ Architecture & Design

- **Hybrid Execution Engine (Tauri v2 Rust IPC + Express SSE)**:
  When running as a native desktop app, `src-tauri/src/lib.rs` spawns `winget` with `CREATE_NO_WINDOW` (`0x08000000`) and streams stdout/stderr lines over Tauri events. When running in web mode on port 3000, `server.ts` streams real-time process output over NDJSON HTTP streams.
- **Visual Progress Telemetry**:
  `ProgressSection.tsx` pairs a compact Recharts donut chart (`PieChart`) with linear overall and marquee task bars for clear at-a-glance completion feedback.
- **Automatic Conflict Resolution**:
  Automatically detects locked processes (`EpicGamesLauncher.exe`, `EpicWebHelper.exe`, `ffmpeg.exe`) prior to upgrade/install and offers a 1-click **Terminate Process & Retry** workflow if an installer returns an MSI or file-lock error code.

---

## 🔧 Troubleshooting & Exit Code Remediation

| Exit Code (Decimal) | Hex Code | Meaning | Built-in Remediation |
|---|---|---|---|
| `2316632137` | `0x8A150049` | `APPINSTALLER_CLI_ERROR_MSI_INSTALL_FAILED` (MSI installer failed, often due to running launcher) | Automatically terminates `EpicGamesLauncher.exe` / `EpicWebHelper.exe` and retries with `--force`. |
| `2316632151` | `0x8A150057` | `APPINSTALLER_CLI_ERROR_INSTALL_FILE_IN_USE` (Target binary locked by active process) | Terminates active `ffmpeg.exe` / media processes via `taskkill /F /IM` and retries with `--force`. |
| `-1978335189` | `0x8A15002B` | No applicable upgrade found | Package is already at the latest version. |

---

## 🗺️ Roadmap & To-Do

See [`todo.md`](todo.md) for the complete project roadmap, completed v1.0.0 deliverables, and upcoming v1.1.0+ features (including live `winget search` querying, package pinning, and WinGet DSC `.winget` configuration export).

---

## 🤝 Contributing

Contributions, package suggestions, and bug reports are welcome!

```bash
# Type-check and validate the web/desktop frontend
npm run lint

# Build production bundle
npm run build
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
