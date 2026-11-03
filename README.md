# Winget-Install-Packages 🚀

[![PowerShell](https://img.shields.io/badge/PowerShell-5.1%20%7C%207%2B-blue.svg?logo=powershell)](https://github.com/PowerShell/PowerShell)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6.svg?logo=windows)](https://www.microsoft.com/windows)
[![Package Manager](https://img.shields.io/badge/Manager-winget-4D90FE.svg)](https://learn.microsoft.com/windows/package-manager/winget/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A clean, powerful PowerShell automation toolset for batch installing and updating software on Windows machines using the official **Windows Package Manager** (`winget`). Includes both a headless **CLI batch installer** and a modern, responsive **Windows Forms Graphical User Interface (GUI)**.

---

## 📑 Table of Contents

- [Features](#-features)
- [Prerequisites](#-prerequisites)
- [Project Structure](#-project-structure)
- [Quick Start & Usage](#-quick-start--usage)
  - [1. CLI Batch Installer](#1-cli-batch-installer)
  - [2. Windows Forms GUI](#2-windows-forms-gui)
- [GUI Interface Overview](#-gui-interface-overview)
- [Configuring Packages (`packages.json`)](#-configuring-packages-packagesjson)
  - [Schema Definition](#schema-definition)
  - [Adding New Packages](#adding-new-packages)
- [Current Package Catalog](#-current-package-catalog)
- [Architecture & Design](#-architecture--design)
- [Troubleshooting](#-troubleshooting)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

- ⚡ **Automated Unattended Installation**: Installs curated software silently with `--silent`, `--accept-package-agreements`, and `--accept-source-agreements` pre-configured.
- 🖥️ **Interactive WinForms GUI**:
  - **Install Tab**: Checkbox list of standard applications with bulk Select All / Clear actions.
  - **Updates Tab**: One-click scan for out-of-date software (`winget upgrade`), version comparison (Installed vs. Available), and targeted upgrades.
  - **Non-Blocking UI**: Background process execution monitored via Windows Forms `Timer` ticks—no frozen windows or unresponsive states during long installs.
  - **Dual Progress & Live Logging**: Real-time log viewer with timestamps alongside overall percentage and current task activity bars.
- 📦 **Multi-Source Support**: Native support for standard community manifests (`winget`) and Microsoft Store apps (`msstore`).
- 🔄 **Cross-Version PowerShell Support**: Fully compatible with both legacy **Windows PowerShell 5.1** and modern **PowerShell 7+ (`pwsh`)**.

---

## 📋 Prerequisites

Before running the scripts, ensure your system meets the following requirements:

1. **Operating System**: Windows 10 (version 1809 or later) or Windows 11.
2. **Windows Package Manager (`winget`)**:
   - Pre-installed on Windows 11 and recent builds of Windows 10 via the **App Installer** package.
   - Verify availability by running:
     ```powershell
     winget --version
     ```
   - If missing, install **App Installer** from the [Microsoft Store](https://apps.microsoft.com/detail/9nblggh4nns1) or download the latest release from the [winget-cli GitHub Releases](https://github.com/microsoft/winget-cli/releases).
3. **PowerShell**:
   - Windows PowerShell 5.1 (built into Windows) or [PowerShell 7+](https://github.com/PowerShell/PowerShell/releases).
4. **Execution Policy**:
   - Allow local script execution for the current session:
     ```powershell
     Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
     ```

---

## 📂 Project Structure

```
Winget-Install-Packages/
├── packages.json                   # External package catalog (JSON format)
├── Winget-Install-Packages.ps1     # CLI batch installer with progress indicator
├── Winget-Install-Packages-GUI.ps1 # Asynchronous WinForms GUI application
├── todo.md                         # Project roadmap, task tracking, and backlog
├── AGENTS.md                       # Agent instructions and workspace documentation
└── .agents/
    └── skills/
        └── winget-package-manager/ # Standard operating procedures & validation skills
```

---

## 🚀 Quick Start & Usage

### 1. CLI Batch Installer

The CLI script is ideal for new system setups, cloud images, or unattended provisioning. It automatically detects `packages.json` in the script directory (with embedded fallback), verifies `winget` prerequisites, and supports simulation and logging.

```powershell
# Standard unattended installation (using modern PowerShell or Windows PowerShell 5.1)
pwsh -ExecutionPolicy Bypass -File .\Winget-Install-Packages.ps1

# Dry-run simulation (no changes made)
pwsh -ExecutionPolicy Bypass -File .\Winget-Install-Packages.ps1 -DryRun

# Interactive package selection with persistent file logging
pwsh -ExecutionPolicy Bypass -File .\Winget-Install-Packages.ps1 -Interactive -LogPath .\logs\install.log

# Custom package list
pwsh -ExecutionPolicy Bypass -File .\Winget-Install-Packages.ps1 -ConfigFile .\my-packages.json
```

#### CLI Parameters

| Parameter | Type | Description |
|---|---|---|
| `-ConfigFile <path>` | String | Path to a custom JSON package catalog. Defaults to `$PSScriptRoot\packages.json` if present, or embedded fallback. |
| `-DryRun` / `-WhatIf` | Switch | Simulates the execution without running `winget install`. Previews all generated command lines. |
| `-LogPath <path>` | String | Logs color-coded console messages and timestamped entries (`[yyyy-MM-dd HH:mm:ss]`) to a text file. |
| `-Interactive` | Switch | Interactively prompts for which packages to install using ranges (e.g., `1-5`), comma-separated numbers, or `all`. |
| `-SkipAgreementPrompts` | Switch | Controls whether `--accept-package-agreements` and `--accept-source-agreements` are passed. Defaults to `$true`. Use `-SkipAgreementPrompts:$false` or `-PromptForAgreements` to prompt for agreements. |
| `-PromptForAgreements` | Switch | Convenience switch to prompt for licenses and source agreements interactively. |

**Execution & Metrics:**
- Verifies that `winget` is installed and provides remediation steps if missing.
- Shows live console progress via `Write-Progress` and color-coded status messages.
- Displays an **Execution Summary** with elapsed runtime, success/failure counts, and detailed failure exit codes.
- Returns exit code `0` when all commands succeed, or `1` if any fail.

---

### 2. Windows Forms GUI

The GUI tool provides full interactive control over package selections and software updates.

```powershell
# Launch with Windows PowerShell
powershell -ExecutionPolicy Bypass -File .\Winget-Install-Packages-GUI.ps1

# Or launch with PowerShell 7+
pwsh -ExecutionPolicy Bypass -File .\Winget-Install-Packages-GUI.ps1
```

---

## 🖼️ GUI Interface Overview

The GUI application features a dual-tab layout with real-time feedback:

```
+-----------------------------------------------------------------------------------+
|  Winget Package Manager                                                           |
+-----------------------------------------------------------------------------------+
|  [ Install Packages ]   [ Available Updates ]                                     |
| +-------------------------------------------------------------------------------+ |
| | [X] | Package Name       | Package ID                      | Source  | Status | |
| |-----|--------------------|---------------------------------|---------|--------| |
| | [x] | 7-Zip              | 7zip.7zip                       | winget  | Ready  | |
| | [x] | Git                | Git.Git                         | winget  | Ready  | |
| | [x] | VSCode             | Microsoft.VisualStudioCode      | winget  | Ready  | |
| | [ ] | Steam              | Valve.Steam                     | winget  | Ready  | |
| +-------------------------------------------------------------------------------+ |
|  [ Select All ]  [ Clear All ]                           [ Start Installation ]   |
|-----------------------------------------------------------------------------------|
|  Overall Progress: 3 of 15 (20%)                                                  |
|  [==========================----------------------------------------------------] |
|  Current task: Installing Git.Git...                                              |
|  [||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||] |
|                                                                                   |
|  Activity & Log Output:                                                           |
| +-------------------------------------------------------------------------------+ |
| | [10:14:02] Application initialized. 37 packages loaded.                       | |
| | [10:14:05] Starting install for 15 package(s).                                 | |
| | [10:14:07] [1/15] Installing 7-Zip (7zip.7zip)...                             | |
| | [10:14:15] [SUCCESS] 7-Zip installed successfully.                             | |
| +-------------------------------------------------------------------------------+ |
|  Status: Ready                                                  [ Close Window ]  |
+-----------------------------------------------------------------------------------+
```

### Key Controls & Workflow:
- **Install Tab**:
  1. Select individual applications using the checkboxes, or click **Select All** / **Clear All**.
  2. Click **Start Installation** to begin queued installation.
  3. Track individual status (`Queued` → `Installing` → `Success` / `Failed`) directly in the table.
- **Updates Tab**:
  1. Click **Scan for Updates** to query `winget upgrade`.
  2. Review current installed version against the newest available version.
  3. Select the desired updates and click **Start Update**.
- **Live Output Log**: Real-time standard output and diagnostic feedback captured from `winget`.

---

## ⚙️ Configuring Packages (`packages.json`)

Package manifests are maintained in [`packages.json`](file:///e:/WindowsPowerShell/Winget-Install-Packages/packages.json) and embedded as defaults in both script files.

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

1. Verify the package exists in the repository:
   ```powershell
   winget search "<Package Name>"
   winget show --id "<Package.ID>"
   ```
2. Add the entry to [`packages.json`](file:///e:/WindowsPowerShell/Winget-Install-Packages/packages.json).
3. Synchronize the entry into the `$configJson` block in both [`Winget-Install-Packages.ps1`](file:///e:/WindowsPowerShell/Winget-Install-Packages/Winget-Install-Packages.ps1) and [`Winget-Install-Packages-GUI.ps1`](file:///e:/WindowsPowerShell/Winget-Install-Packages/Winget-Install-Packages-GUI.ps1).
4. Run syntax validation to ensure consistency.

---

## 📦 Current Package Catalog

The default catalog includes 37 curated tools spanning system utilities, developer tools, media players, and gaming clients:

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

- **Decoupled Asynchronous Execution**:
  Instead of freezing the UI thread during network-heavy installations, `Winget-Install-Packages-GUI.ps1` uses `System.Diagnostics.Process` with output redirection to temporary log files. WinForms `Timer` components poll exit status and stream logs into the interface.
- **DPI-Aware WinForms**:
  Utilizes `[System.Windows.Forms.Application]::EnableVisualStyles()` and dynamic font scaling for clean display across modern high-DPI monitors.
- **Robust Error Handling**:
  Captures both standard output and standard error, records exit codes (`$LASTEXITCODE`), and alerts users with clear error logs on failures.

---

## 🔧 Troubleshooting

### 1. `winget` is not recognized as an internal or external command
- Ensure Windows 10/11 is updated.
- Install or repair **App Installer** from the [Microsoft Store](https://apps.microsoft.com/detail/9nblggh4nns1).
- Add the winget binary path to your environment variables if needed (`%LOCALAPPDATA%\Microsoft\WindowsApps`).

### 2. Script execution error (`Running scripts is disabled on this system`)
- Bypass the execution policy temporarily for the session:
  ```powershell
  Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  ```

### 3. Administrator privileges (UAC Prompts)
- Some software installers require administrative rights. It is recommended to run your PowerShell terminal as **Administrator** before launching the scripts to prevent multiple UAC prompts.

---

## 🤝 Contributing

Contributions, package suggestions, and bug reports are welcome!

### Testing Changes & AST Validation
Before submitting changes, ensure JSON schemas and PowerShell scripts pass syntax validation:

```powershell
# 1. Validate packages.json
Get-Content .\packages.json -Raw | ConvertFrom-Json | Out-Null

# 2. Validate PowerShell AST Syntax
$tokens = $null; $errors = $null
[System.Management.Automation.Language.Parser]::ParseFile((Resolve-Path .\Winget-Install-Packages.ps1), [ref]$tokens, [ref]$errors)
[System.Management.Automation.Language.Parser]::ParseFile((Resolve-Path .\Winget-Install-Packages-GUI.ps1), [ref]$tokens, [ref]$errors)
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
