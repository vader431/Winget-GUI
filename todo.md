# Project TODO & Roadmap

This document outlines pending tasks, planned features, technical debt, and architectural improvements for **Winget-Install-Packages**.

---

## 📌 Status Summary

- [x] **Core CLI Batch Installer**: Silent installation of predefined packages with progress bar.
- [x] **CLI Script Enhancements**: External configuration loading, CLI flags (`-DryRun`, `-WhatIf`, `-LogPath`, `-Interactive`, `-ConfigFile`, `-SkipAgreementPrompts`), dependency pre-checks, and execution metrics.
- [x] **Dual-Tab WinForms GUI**: Install tab and Updates scan/upgrade tab with asynchronous process monitoring.
- [x] **Agent Skills & Documentation**: Standard operating procedures documented in [`AGENTS.md`](file:///e:/WindowsPowerShell/Winget-Install-Packages/AGENTS.md) and [`.agents/skills/winget-package-manager/SKILL.md`](file:///e:/WindowsPowerShell/Winget-Install-Packages/.agents/skills/winget-package-manager/SKILL.md).
- [x] **Data Consistency**: Package synchronization between [`packages.json`](file:///e:/WindowsPowerShell/Winget-Install-Packages/packages.json) and script files.
- [x] **Repository Setup**: Initialized Git repository, `.gitignore`, license, and public documentation.

---

## 🚨 Priority 1: Data Consistency & Repository Hygiene

- [x] **Synchronize `packages.json` with Script Configurations**
  - **Issue**: [`packages.json`](file:///e:/WindowsPowerShell/Winget-Install-Packages/packages.json) was missing 12 entries present in [`Winget-Install-Packages.ps1`](file:///e:/WindowsPowerShell/Winget-Install-Packages/Winget-Install-Packages.ps1) and [`Winget-Install-Packages-GUI.ps1`](file:///e:/WindowsPowerShell/Winget-Install-Packages/Winget-Install-Packages-GUI.ps1) (37 total entries).
  - **Action**: Added the 12 missing packages to [`packages.json`](file:///e:/WindowsPowerShell/Winget-Install-Packages/packages.json):
    - `Anthropic.Claude` (Claude)
    - `Blizzard.BattleNet` (Battle.net)
    - `ElectronicArts.EADesktop` (EA app)
    - `EpicGames.EpicGamesLauncher` (Epic Games Launcher)
    - `Foxit.FoxitReader` (Foxit Reader)
    - `voidtools.Everything` (Everything)
    - `Axosoft.GitKraken` (GitKraken)
    - `GOG.Galaxy` (GOG Galaxy)
    - `Google.AntigravityIDE` (AntigravityIDE)
    - `Ollama.Ollama` (Ollama)
    - `Microsoft.PowerToys` (PowerToys)
    - `UnslothAI.Unsloth` (Unsloth)
- [x] **Git Repository Initialization**
  - Initialize local git repository (`git init`).
  - Create [`.gitignore`](file:///e:/WindowsPowerShell/Winget-Install-Packages/.gitignore) (ignore temporary logs `*.log`, test artifacts, and OS files).
- [x] **Create Comprehensive [`README.md`](file:///e:/WindowsPowerShell/Winget-Install-Packages/README.md)**
  - Project description, prerequisites (PowerShell 5.1 / 7+, Windows Package Manager `winget`).
  - Usage instructions for CLI and GUI.
  - Screenshots / UI preview and contribution guide.
- [x] **Add License File**
  - Select and add an appropriate open-source license (e.g., [MIT License](file:///e:/WindowsPowerShell/Winget-Install-Packages/LICENSE)).

---

## ⚙️ Priority 2: CLI Script Enhancements (`Winget-Install-Packages.ps1`)

- [x] **External Configuration Loading with Fallback**
  - Check for local `packages.json` in the script directory first (`$PSScriptRoot\packages.json`).
  - Fallback to embedded `$configJson` string if the file is absent.
  - Avoid duplicate definitions across scripts.
- [x] **Command-Line Parameters & Flags**
  - `-ConfigFile <path>`: Allow specifying a custom package list file.
  - `-WhatIf` / `-DryRun`: Simulate installations without executing `winget install`.
  - `-LogPath <path>`: Log output to a designated file with timestamps.
  - `-Interactive`: Allow choosing packages interactively in console before starting.
  - `-SkipAgreementPrompts`: Option to toggle `--accept-package-agreements` / `--accept-source-agreements`.
- [x] **Environment & Dependency Pre-Checks**
  - Verify that `winget` is installed and accessible in `$env:PATH`.
  - Display user-friendly remediation instructions if `winget` is missing (e.g., install App Installer from Microsoft Store).
- [x] **Execution Summary & Metrics**
  - Output total elapsed runtime, succeeded count, failed count, and skipped items.
  - Include specific exit codes and error logs on failure.

---

## 🖥️ Priority 3: GUI Application Enhancements (`Winget-Install-Packages-GUI.ps1`)

- [ ] **Dynamic Configuration Loading**
  - Unify config loading: load `packages.json` dynamically by default with fallback to embedded JSON.
  - Add "Open Package List..." button to load custom package JSON files at runtime.
  - Add "Save Package List..." button to export the current selection.
- [ ] **Package Search & Filtering**
  - Add a quick filter/search box above the ListView in both the **Install** and **Updates** tabs.
  - Filter list items in real time as the user types.
- [ ] **Installed Status Detection on Install Tab**
  - Add a "Check Installed" button to inspect whether listed packages are already installed on the machine (using `winget list --id <id>`).
  - Display current local version vs. status in the `Status` column (e.g., "Installed (v1.2.3)").
- [ ] **Cancellation / Abort Support**
  - Add a "Cancel" button to safely terminate any running `winget` child process and abort the remaining queued operations.
  - Prevent orphaned background processes if the window is forced to close.
- [ ] **Package Categorization & Tagging**
  - Support category grouping in the ListView (e.g., Browsers, Developer Tools, Gaming, Media, System Utilities).
  - Add category headers or group views in WinForms ListView.
- [ ] **Export & Log Management**
  - Add "Save Log..." button to write the full console log to a user-selected text file.
  - Add "Copy Log" button to copy log box contents to clipboard.
- [ ] **UI Polish & Responsiveness**
  - Enable responsive form resizing (set `MaximizeBox = $true` and adjust control dock/anchoring).
  - High-DPI support refinement across multiple display scales.

---

## 🧪 Priority 4: Testing, Automation & CI/CD

- [ ] **Automated Syntax & Schema Validation**
  - Add validation script (`tests/Validate-Packages.ps1`) to ensure:
    1. `packages.json` is valid JSON and adheres to schema.
    2. IDs exist in winget repositories (`winget show --id <id>`).
    3. PowerShell scripts pass AST parsing (`[System.Management.Automation.Language.Parser]::ParseFile`).
- [ ] **PSScriptAnalyzer Integration**
  - Add PSScriptAnalyzer settings (`PSScriptAnalyzerSettings.psd1`).
  - Run linting checks on both `.ps1` files to maintain clean code conventions.
- [ ] **Pester Unit Tests**
  - Write unit tests for JSON parsing, argument formatting (`ConvertTo-CommandLineArgument`), and list manipulation.
- [ ] **GitHub Actions Workflow**
  - Run syntax validation and PSScriptAnalyzer automatically on pull requests and pushes to `main`.

---

## 📦 Package Catalog Wishlist & Audit

- [ ] Periodically audit IDs for deprecated or renamed manifests in `winget-pkgs`.
- [ ] Consider adding popular tools (based on user demand):
  - `Docker.DockerDesktop`
  - `Microsoft.WindowsTerminal`
  - `7zip.7zip` (verify latest source)
  - `Postman.Postman`
  - `VideoLAN.VLC`
