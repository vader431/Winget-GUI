# Winget Package Manager 🚀

[![Version](https://img.shields.io/badge/Version-1.1.0-informational.svg)](package.json)
[![CI](https://github.com/microsoft/winget-pkgs/actions/workflows/ci.yml/badge.svg)](.github/workflows/ci.yml)
[![PowerShell](https://img.shields.io/badge/PowerShell-5.1%20%7C%207%2B-blue.svg?logo=powershell)](https://github.com/PowerShell/PowerShell)
[![Tauri](https://img.shields.io/badge/Tauri-v2.0-FFC131.svg?logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6.svg?logo=windows)](https://www.microsoft.com/windows)
[![Package Manager](https://img.shields.io/badge/Manager-winget-4D90FE.svg)](https://learn.microsoft.com/windows/package-manager/winget/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A comprehensive automation toolset and desktop application for batch installing, updating, and uninstalling software on Windows machines using the official **Windows Package Manager** (`winget`). Includes a **React + Tauri v2 Native Desktop GUI**, a **Full-Stack Web Interface**, a **Windows Forms GUI**, and a headless **PowerShell CLI batch installer**.

---

## 📑 Table of Contents

- [Features](#-features)
- [Prerequisites](#-prerequisites)
- [Project Structure](#-project-structure)
- [Quick Start & Usage](#-quick-start--usage)
  - [0. 1-Click Setup & Build Scripts (Windows)](#0-1-click-setup--build-scripts-windows)
  - [1. Web & Express Live Interface](#1-web--express-live-interface)
  - [2. Tauri v2 Standalone Desktop App](#2-tauri-v2-standalone-desktop-app)
  - [3. CLI Batch Installer](#3-cli-batch-installer)
  - [4. Windows Forms GUI](#4-windows-forms-gui)
- [GUI Interface Overview](#-gui-interface-overview)
- [Keyboard Shortcuts](#-keyboard-shortcuts)
- [Configuring Packages (`packages.json`)](#-configuring-packages-packagesjson)
  - [Schema Definition (`public/packages.schema.json`)](#schema-definition-publicpackagesschemajson)
  - [Adding New Packages](#adding-new-packages)
- [Current Package Catalog](#-current-package-catalog)
- [Architecture & Design](#-architecture--design)
- [CI/CD Pipeline (GitHub Actions)](#-cicd-pipeline-github-actions)
- [Troubleshooting & Exit Code Remediation](#-troubleshooting--exit-code-remediation)
- [Roadmap & To-Do](#-roadmap--to-do)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

- ⚡ **Live Unattended Execution**: Installs and upgrades curated software silently with `--silent`, `--accept-package-agreements`, `--accept-source-agreements`, and `--force` support.
- 🗑️ **Uninstall Tab (`winget uninstall`)**: Live scanning of installed Winget repository packages (`winget list --source winget --accept-source-agreements`), single-click or batch uninstallation with confirmation modal, and standalone uninstaller script export.
- 🖥️ **Modern Interactive GUI (Web & Tauri v2 Desktop)**:
  - **Multi-Profile Catalog Presets (`PresetSelector.tsx`)**: 1-click selection bundles (*Full Catalog*, *Developer Workstation*, *Gaming Rig*, *Media & Creation Studio*, *Minimal Essentials*) plus custom user-saved presets persisted in `localStorage`.
  - **Live Winget Repository Search (`winget search`)**: Query 10,000+ official packages in real time inside the "Add Custom Package" modal alongside instant autocomplete suggestions.
  - **Accordion Category Grouping**: Organizes packages by category (*Development & AI*, *Browsers & Internet*, *System Utilities*, *Media & Creation*, *Gaming & Launchers*, *AI Assistants*) with per-category counters and bulk toggles.
  - **Automatic Persistence**: Saves custom package additions, removals, presets, and checkbox selections automatically to `localStorage` with 1-click default catalog restoration.
  - **Updates Tab**: One-click scan for out-of-date software (`winget upgrade --include-unknown`), version comparison (Installed vs. Available), and targeted upgrades.
  - **Visual Progress Telemetry**: Integrated Recharts circular progress gauge alongside overall percentage and active task marquee bars, plus a fixed-height scrollable live log viewer.
  - **Global Keyboard Shortcuts**: Complete keyboard navigation for power users (`Ctrl+S`, `Ctrl+F`, `Ctrl+R`, `Ctrl+1/2/3`, `Esc`).
  - **Smart Conflict & Exit Code Remediation**: Translates Winget hex exit codes (`0x8A150049` / `2316632137` MSI failure, `0x8A150057` / `2316632151` file in use) and automatically terminates conflicting background processes (e.g., `EpicGamesLauncher.exe`, `ffmpeg.exe`) before retrying.
- 🎨 **Official 3D Brand App Icon**: Precision-crafted 32-bit RGBA transparent isometric 3D package cube with glowing vortex core, Windows chevron, and luminous terminal prompt glyph (`>_`), embedded into Tauri Windows desktop icons (`.ico`, `.png`, `Square*Logo.png`), runtime window setup hook, WinForms GUI window icon, and high-DPI web assets (`/public/app-icon.png`, `/public/app-icon.svg`, `/public/favicon.ico`).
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
   - Rust toolchain (`winget install Rustlang.Rustup`) for compiling the standalone Tauri v2 desktop executable (`npm run tauri:build` or `build.bat`).
4. **PowerShell**:
   - Windows PowerShell 5.1 or [PowerShell 7+](https://github.com/PowerShell/PowerShell/releases).

---

## 📂 Project Structure

```
Winget-Install-Packages/
├── .github/workflows/              # Automated GitHub Actions CI/CD workflows (main.yml, ci.yml, release.yml)
├── public/                         # Static web assets, 32-bit RGBA 3D app-icon.png, app-icon.svg, & JSON schema
├── packages.json                   # External package catalog (JSON format)
├── Winget-Install-Packages.ps1     # Headless PowerShell CLI batch installer
├── Winget-Install-Packages-GUI.ps1 # Asynchronous WinForms GUI application
├── setup.bat                       # 1-click prerequisite validation & npm setup script
├── build.bat                       # 1-click native desktop compilation (Tauri .exe / .msi) + icon cache refresh
├── server.ts                       # Express + Vite live backend for winget streaming & search
├── src/                            # React 19 + TypeScript frontend source
│   ├── App.tsx                     # Main state, persistence, presets, and execution controller
│   ├── components/                 # Header, InstallTab, UpdatesTab, UninstallTab, PresetSelector, ProgressSection, LogViewer
│   ├── data/                       # Curated catalog (packages.ts), suggestions, & profile presets (presets.ts)
│   └── utils/                      # Winget stream client, Tauri bridge, & exit code translator
├── src-tauri/                      # Tauri v2 native Rust desktop backend
│   ├── Cargo.toml                  # Rust crate manifest (winget_gui_lib v1.1.0)
│   ├── tauri.conf.json             # Tauri window and bundler configuration
│   ├── icons/                      # Multi-resolution 32-bit RGBA desktop icons (.ico, .png, .icns)
│   └── src/                        # Native Rust commands (lib.rs, main.rs)
├── todo.md                         # Project roadmap, completed milestones, and backlog
├── AGENTS.md                       # Agent instructions and workspace documentation
└── README.md                       # Project documentation
```

---

## 🚀 Quick Start & Usage

### 0. 1-Click Setup & Build Scripts (Windows)

```cmd
# Validate environment (Node.js, Rust/Cargo), install dependencies, and check Tauri
setup.bat

# Clean cached executable resource, compile native release (.exe, NSIS, MSI), and refresh Windows icon cache
build.bat
```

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

The **Winget Package Manager** (`v1.1.0`) interface features a dual-pane layout with multi-profile catalog presets, category accordions, a scrollable real-time log terminal, and a Recharts circular progress gauge:

```
+---------------------------------------------------------------------------------------------------+
|  Winget Package Manager [v1.1.0] [Live System]      [Desktop App] [View Script] [Export/Import]   |
+---------------------------------------------------------------------------------------------------+
|  [ Install Packages (37) ]   [ Available Updates ]   [ Uninstall Packages ]                       |
| +--------------------------------------------------+ +------------------------------------------+ |
| | Presets: [Full Catalog] [Developer] [Gaming] ... | | Activity & Log Output                    | |
| | ▼ Development & AI (10/10)         [Deselect All]| | [10:14:02] Initialized v1.1.0            | |
| |   [x] Git                Git.Git           Ready | | [10:14:05] Installing...                 | |
| |   [x] VSCode             Microsoft.VSCode  Ready | | [10:14:15] [SUCCESS] Git                 | |
| | ▼ System Utilities (8/8)           [Deselect All]| |                                          | |
| |   [x] 7-Zip              7zip.7zip         Ready | |                                          | |
| +--------------------------------------------------+ +------------------------------------------+ |
|---------------------------------------------------------------------------------------------------|
|  ( 20% )  Overall progress: 3 of 15 (20%)  [========--------------------------------------------] |
|   3/15    Current task: Installing Git.Git [||||||||||||||||||||||||||||||||||||||||||||||||||||] |
|  Status: Installing 3 of 15: Git...                                               [ Cancel Task ] |
|  [ Start Install ] [ Scan Updates ] [ Select All ] [ Clear ]                     [ Reset Status ] |
+---------------------------------------------------------------------------------------------------+
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action | Scope / Context |
|---|---|---|
| `Ctrl+S` / `Cmd+S` | **Start Execution** | Starts batch installation, upgrade, or uninstallation based on active tab |
| `Ctrl+F` / `Cmd+F` | **Run Scan** | Scans out-of-date updates (Updates tab) or installed packages (Uninstall tab) |
| `Ctrl+R` / `Cmd+R` | **Reset Status** | Clears task counters and restores package statuses to `Ready` |
| `Ctrl+1` | **Switch to Install Tab** | Switches view to package installation catalog |
| `Ctrl+2` | **Switch to Updates Tab** | Switches view to system upgradable packages |
| `Ctrl+3` | **Switch to Uninstall Tab** | Switches view to installed system software list |
| `Escape` | **Close Modal** | Dismisses Script Preview, Settings, or Desktop Build modal |

---

## ⚙️ Configuring Packages (`packages.json`)

Package manifests are maintained in [`packages.json`](packages.json), validated against [`public/packages.schema.json`](public/packages.schema.json), and synchronized across the Web/Tauri catalog and PowerShell scripts.

### Schema Definition (`public/packages.schema.json`)

```json
{
  "$schema": "./public/packages.schema.json",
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

- **`id`** *(string, required, pattern `^[A-Za-z0-9._+-]+$`)*: The unique winget package identifier (e.g., `Git.Git`) or Microsoft Store 12-character ID (e.g., `9PLM9XGG6VKS`).
- **`name`** *(string, required)*: User-friendly label displayed in the GUI and log outputs.
- **`source`** *(string, optional, enum `["winget", "msstore"]`)*: Set to `"msstore"` for Microsoft Store apps. Omit for standard `winget` repository entries.
- **`category`** *(string, optional)*: Optional category classification used in the GUI.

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

## 🚀 CI/CD Pipeline (GitHub Actions)

The repository includes production-ready GitHub Actions workflows located in [`.github/workflows/`](.github/workflows/):

### 1. Unified Main Pipeline (`main.yml`) & Continuous Integration (`ci.yml`)
Triggered on pushes to `main`, pull requests, and version tags (`v*`):
- **Dependencies & Linting**: Executes `npm install` and `npm run lint` (`tsc --noEmit`).
- **JSON Schema Validation (`ajv-cli`)**: Validates `packages.json` against `public/packages.schema.json` using `npx ajv-cli validate -s public/packages.schema.json -d packages.json --spec=draft7`.
- **Web Frontend Build**: Compiles the React 19 + TypeScript production bundle (`npm run build`).
- **PowerShell Syntax & AST Validation**: Validates `Winget-Install-Packages.ps1` and `Winget-Install-Packages-GUI.ps1` using the PowerShell Abstract Syntax Tree (`[System.Management.Automation.Language.Parser]`).
- **Tauri Native Crate Check**: Runs `cargo check` inside `src-tauri` on `windows-latest`.

### 2. Multi-Target Release Packaging (`main.yml` / `release.yml`)
Triggers automatically on version tags matching `v*` (e.g., `v1.0.0`):
- Builds production Windows desktop installers (`.msi` and `.exe`) using `tauri-apps/tauri-action@v0`.
- Generates SHA-256 checksums (`checksums-sha256.txt`) for all installer artifacts.
- Packages portable release bundles containing `Winget-Install-Packages.ps1`, `Winget-Install-Packages-GUI.ps1`, and `packages.json`.
- Publishes automated GitHub Releases with release notes and downloadable assets.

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
