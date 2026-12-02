# Winget Package Manager

[![Version](https://img.shields.io/badge/Version-1.1.0-informational.svg)](package.json)

## Overview
**Winget Package Manager** (`v1.1.0`) is a complete automation toolset and desktop application for batch installing, updating, and uninstalling Windows applications using the Windows Package Manager (`winget`). It includes:
1. **React 19 + Express Full-Stack Web GUI** (running on port 3000)
2. **Tauri v2 Native Desktop Application** (`src-tauri`)
3. **PowerShell CLI Batch Installer** (`Winget-Install-Packages.ps1`)
4. **Windows Forms Graphical User Interface** (`Winget-Install-Packages-GUI.ps1`)

---

## Project Structure

```
Winget-Install-Packages/
├── .github/workflows/              # Automated GitHub Actions CI/CD workflows
│   ├── main.yml                    # Unified CI/CD pipeline (main branch + v* tags, ajv-cli)
│   ├── ci.yml                      # CI: Web build, lint, PS AST check, package schema
│   └── release.yml                 # Release: Automated Windows installer builds on tags
├── public/
│   ├── app-icon.png                # Official 32-bit RGBA transparent 3D isometric cube icon
│   ├── app-icon.svg                # Official vector SVG brand icon
│   ├── favicon.ico                 # Multi-size 32-bit RGBA Windows/Web icon
│   └── packages.schema.json        # Formal JSON Schema Draft-07 for packages.json
├── packages.json                   # External package list definition (JSON format)
├── Winget-Install-Packages.ps1     # CLI automation script with progress bar
├── Winget-Install-Packages-GUI.ps1 # WinForms GUI with Install and Update tabs
├── setup.bat                       # 1-click prerequisite validation & npm setup script
├── build.bat                       # 1-click native desktop compilation (Tauri .exe / .msi)
├── build-installers.ps1            # PowerShell script to build & collect .exe / NSIS / .msi installers
├── server.ts                       # Express + Vite live backend on port 3000
├── src/                            # React + TypeScript + Tailwind UI components
│   ├── App.tsx                     # Application state, localStorage persistence, live execution
│   ├── components/                 # Header, InstallTab, UpdatesTab, UninstallTab, ProgressSection, LogViewer, PresetSelector, ToastContainer
│   ├── hooks/                      # Custom React hooks (useTheme)
│   ├── data/                       # Curated package catalog, autocomplete suggestions & presets (presets.ts)
│   └── utils/                      # Winget streaming, Tauri IPC bridge, exit code translation
├── src-tauri/                      # Tauri v2 native Rust desktop application & 32-bit RGBA icons
├── .agents/skills/                 # Workspace skills (winget-catalog-sync, winget-app-verify, winget-error-diagnostics)
├── TODO.md                         # Project roadmap and task tracking
├── README.md                       # Comprehensive user & developer documentation
└── AGENTS.md                       # Agent instructions and workspace documentation
```

---

## Files and Components

### 1. `packages.json` & `public/packages.schema.json`
- **Purpose**: Defines standard software packages to install and enforces schema structure (`required: ["id", "name"]`, `additionalProperties: false`, ID regex pattern, and `source` enum `["winget", "msstore"]`).
- **Schema**:
  ```json
  {
    "$schema": "./public/packages.schema.json",
    "packages": [
      {
        "id": "Vendor.PackageName",
        "name": "Display Name",
        "source": "msstore" // Optional: specify custom source like 'msstore' or default to 'winget'
      }
    ]
  }
  ```

### 2. Web & Tauri Desktop GUI (`src/` & `src-tauri/`)
- **Purpose**: Modern interactive desktop and web interface for `winget`.
- **Key Features**:
  - **Header**: Displays **Winget Package Manager** with the official 3D isometric icon, `v1.1.0` version badge, live host status indicator, **Admin / Run as Admin** elevation button (`relaunch_as_admin` in Tauri, `/api/system/elevate` in Express), and quick actions (Desktop App, View Script, Export/Import JSON, Settings).
  - **Install Tab (`InstallTab.tsx`)**: Groups packages by `category` in collapsible accordions, provides multi-profile presets toolbar (`PresetSelector.tsx`), search filtering, individual package uninstallation, and an "Add Custom Package" modal with live Winget repository search (`winget search`) and instant autocomplete suggestions.
  - **Updates Tab (`UpdatesTab.tsx`)**: Scans the system via `winget upgrade --include-unknown` and allows selective batch upgrading.
  - **Uninstall Tab (`UninstallTab.tsx`)**: Scans installed system packages via `winget list --source winget --accept-source-agreements` (showing only winget-managed packages), individual single-click uninstallation with confirmation dialog, and batch uninstallation.
  - **Progress Section (`ProgressSection.tsx`)**: Integrates a clean **Recharts circular progress bar** (`PieChart`) alongside linear overall and active-task marquee progress bars.
  - **Global Keyboard Shortcuts**: Complete accessibility via `Ctrl+S` (Start), `Ctrl+F` (Scan), `Ctrl+R` (Reset), `Ctrl+1/2/3` (Tab switching), and `Escape` (Dismiss modal).
  - **Scrollable Log Viewer (`LogViewer.tsx`)**: Fixed-height scrollable real-time console output with severity badges and error remediation hints.
  - **Error Code Translation (`wingetErrorCodes.ts`)**: Translates MSI/file-lock errors (`0x8A150049`, `0x8A150057`), elevation/access errors (`0x80073D28` / `-2147009240`, `0x80070005`), and resource-in-use errors (`0x80073D02`), and provides 1-click process termination + retry.

### 3. `Winget-Install-Packages.ps1`
- **Purpose**: Headless / CLI batch installer.
- **Execution Flow**:
  1. Parses `packages.json` or embedded `$configJson` package definitions.
  2. Iterates through the list, invoking `winget install --id <id> --silent --accept-package-agreements --accept-source-agreements` (plus `--source <source>` if present).
  3. Displays interactive console progress via `Write-Progress` and logs success/failure status.
  4. Returns appropriate exit codes (`0` on all success, `1` on any failure).

### 4. `Winget-Install-Packages-GUI.ps1`
- **Purpose**: Interactive Windows Forms GUI tool.
- **Key Features**:
  - **Install Tab**: Displays predefined packages with checkboxes, package ID, source, and installation status.
  - **Updates Tab**: Scans the system using `winget upgrade`, parses tabular output, and displays available package updates (installed vs. available versions).
  - **Execution & Process Management**: Launches `winget` processes asynchronously in background processes with output redirected to temp logs, monitored via WinForms `Timer` tick events to keep UI responsive.
  - **Visual Feedback**: Log box with timestamps, dual progress bars (overall percentage + task marquee), and message boxes on completion.

---

## Development & Usage Guidelines

### Running the Web & Desktop App
- **Web Dev Server (Port 3000)**:
  ```bash
  npm run dev
  ```
- **Tauri v2 Native Desktop App**:
  ```bash
  npm run tauri:dev
  npm run tauri:build
  ```

### Running the PowerShell Scripts
- **CLI Script**:
  ```powershell
  pwsh -ExecutionPolicy Bypass -File .\Winget-Install-Packages.ps1
  # or in Windows PowerShell 5.1
  powershell -ExecutionPolicy Bypass -File .\Winget-Install-Packages.ps1
  ```
- **GUI Script**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\Winget-Install-Packages-GUI.ps1
  ```

### Code Style & Conventions
- **Port Constraint**: Always keep the web dev server on port `3000`.
- **PowerShell Version Compatibility**: Support both Windows PowerShell 5.1 and modern PowerShell 7+ (`pwsh`).
- **GUI Technology**: Use `System.Windows.Forms` and `System.Drawing` with DPI/visual styles enabled (`[System.Windows.Forms.Application]::EnableVisualStyles()`) for the `.ps1` GUI, and React 19 + Tailwind CSS + Recharts for the Web/Tauri GUI.
- **Asynchronous Execution**: Avoid freezing UI threads by using streaming processes (`server.ts` / Tauri Rust threads / WinForms timers).
- **Error Handling**: Capture exit codes (`$LASTEXITCODE` / `$process.ExitCode`) and log standard output / error streams for troubleshooting.
- **Synchronization**: Ensure changes to package lists in `packages.json`, `src/data/packages.ts`, `Winget-Install-Packages.ps1`, and `Winget-Install-Packages-GUI.ps1` remain consistent if updated.
