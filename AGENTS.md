# Winget-Install-Packages

## Overview
A PowerShell-based automation toolset for batch installing and updating Windows applications using the Windows Package Manager (`winget`). Includes both a console CLI script and a full-featured Windows Forms graphical user interface (GUI).

---

## Project Structure

```
Winget-Install-Packages/
├── packages.json                   # External package list definition (JSON format)
├── Winget-Install-Packages.ps1     # CLI automation script with progress bar
├── Winget-Install-Packages-GUI.ps1 # WinForms GUI with Install and Update tabs
└── AGENTS.md                       # Agent instructions and workspace documentation
```

---

## Files and Components

### 1. `packages.json`
- **Purpose**: Defines standard software packages to install.
- **Schema**:
  ```json
  {
    "packages": [
      {
        "id": "Vendor.PackageName",
        "name": "Display Name",
        "source": "msstore" // Optional: specify custom source like 'msstore' or default to 'winget'
      }
    ]
  }
  ```

### 2. `Winget-Install-Packages.ps1`
- **Purpose**: Headless / CLI batch installer.
- **Execution Flow**:
  1. Parses embedded `$configJson` package definitions.
  2. Iterates through the list, invoking `winget install --id <id> --silent --accept-package-agreements --accept-source-agreements` (plus `--source <source>` if present).
  3. Displays interactive console progress via `Write-Progress` and logs success/failure status.
  4. Returns appropriate exit codes (`0` on all success, `1` on any failure).

### 3. `Winget-Install-Packages-GUI.ps1`
- **Purpose**: Interactive Windows Forms GUI tool.
- **Key Features**:
  - **Install Tab**: Displays predefined packages with checkboxes, package ID, source, and installation status.
  - **Updates Tab**: Scans the system using `winget upgrade`, parses tabular output, and displays available package updates (installed vs. available versions).
  - **Execution & Process Management**: Launches `winget` processes asynchronously in background processes with output redirected to temp logs, monitored via WinForms `Timer` tick events to keep UI responsive.
  - **Visual Feedback**: Log box with timestamps, dual progress bars (overall percentage + task marquee), and message boxes on completion.

---

## Development & Usage Guidelines

### Running the Scripts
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
- **PowerShell Version Compatibility**: Support both Windows PowerShell 5.1 and modern PowerShell 7+ (`pwsh`).
- **GUI Technology**: Use `System.Windows.Forms` and `System.Drawing` with DPI/visual styles enabled (`[System.Windows.Forms.Application]::EnableVisualStyles()`).
- **Asynchronous Execution**: When launching external commands in GUI scripts, use `System.Diagnostics.Process` with timers or background runspaces to avoid freezing the WinForms UI thread.
- **Error Handling**: Capture exit codes (`$LASTEXITCODE` / `$process.ExitCode`) and log standard output / error streams for troubleshooting.
- **Synchronization**: Ensure changes to package lists in `packages.json`, `Winget-Install-Packages.ps1`, and `Winget-Install-Packages-GUI.ps1` remain consistent if updated.
