# GitHub Actions CI/CD Pipeline Implementation Plan

Automate continuous integration, multi-stage code quality validation, and multi-artifact Windows desktop release packaging for **Winget Package Manager** using GitHub Actions.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> The following architectural decisions were confirmed during the interactive interview:
> - **Full Pipeline Scope**: Validates the Web/Express application, verifies PowerShell automation scripts, and compiles the standalone Tauri v2 native Windows desktop application.
> - **Release Trigger Strategy**: Automatically generates draft/production GitHub Releases with attached Windows installers (`.msi` / `.exe`) and SHA-256 checksums whenever a version tag (e.g. `v1.0.1`) is pushed.
> - **Script & Schema Quality Assurance**: Pull requests and commits to `main` automatically run PowerShell AST syntax checks on both CLI and WinForms scripts, alongside `packages.json` structural validation.

---

### 1. Overview & Core Concept

- **What It Does**: Establishes a two-tier GitHub Actions workflow system:
  1. **Continuous Integration (`ci.yml`)**: Fast, automated feedback on every pull request and push to `main`, validating TypeScript types, Vite bundling, `packages.json` schema conformity, and PowerShell script syntax.
  2. **Release & Desktop Packaging (`release.yml`)**: Compiles the native Rust and Tauri v2 Windows desktop executable on `windows-latest` runners when a semantic version tag (e.g., `v1.0.0`) is published, attaching installers and release notes to GitHub Releases.
- **Target Audience / Persona**: Open-source contributors, Windows sysadmins, and end users downloading precompiled standalone executables without needing Node.js or Rust installed locally.
- **Key Value**: Eliminates manual compilation errors, guarantees PowerShell compatibility across revisions, and delivers zero-friction Windows binary distribution.

---

### 2. Developer Experience & Release Workflow

#### Continuous Integration Flow (Pull Requests & Main Branch)
1. **Trigger**: Push to `main` branch or opening a pull request.
2. **Quality Gates**:
   - **Frontend & Server**: Runs Node.js 20, installs dependencies, verifies TypeScript typing (`npm run lint`), and builds the static Vite bundle (`npm run build`).
   - **PowerShell AST Parser**: Validates both `Winget-Install-Packages.ps1` and `Winget-Install-Packages-GUI.ps1` using the native `[System.Management.Automation.Language.Parser]` engine to prevent runtime syntax breakage.
   - **Catalog Schema**: Confirms `packages.json` is well-formed JSON matching the required schema (`id`, `name`, optional `source`).
   - **Desktop Rust Check**: Runs `cargo check` and `cargo test` in `src-tauri` on Windows runner to catch Rust compiler issues early.

#### Release Distribution Flow (Tag Push)
1. **Trigger**: Push of a semantic version tag matching `v*.*.*` (e.g. `git tag v1.0.1 && git push origin v1.0.1`).
2. **Desktop Build**: Boots a `windows-latest` virtual environment, configures Rust and WebView2, and executes `@tauri-apps/cli` to bundle the native Windows installer (`.msi` and `.exe`).
3. **Artifact Integrity**: Generates `sha256sum` hashes for all compiled binaries.
4. **Publishing**: Creates a GitHub Release, automatically drafts changelog notes from commits, and attaches the release assets.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Two Separate Workflows vs. Monolithic Workflow**
  - *Chosen Approach*: Split into `ci.yml` (lightweight, runs in ~1–2 minutes on Ubuntu + Windows) and `release.yml` (runs on `windows-latest` only on tags).
  - *Why*: Windows runner minutes on GitHub Actions cost twice as much as Linux runners. Running full Tauri desktop packaging on every trivial documentation commit would exhaust runner quotas and delay PR feedback.
  - *Alternatives Considered*: Single monolithic workflow with conditionals—rejected because it creates brittle step-skipping logic and slower developer feedback loops.

- **Decision 2: Rust Dependency Caching**
  - *Chosen Approach*: Integrate `swatinem/rust-cache` within the Tauri build job.
  - *Why*: Compiling Tauri v2, Tokio, and Windows API crates from scratch takes 12–18 minutes on GitHub runners; caching `Cargo.lock` targets reduces recurring build times to under 3–4 minutes.
  - *Alternatives Considered*: Standard `actions/cache`—rejected because `swatinem/rust-cache` handles Cargo fingerprinting, target directory pruning, and multi-key eviction out of the box.

- **Decision 3: PowerShell Syntax Verification Engine**
  - *Chosen Approach*: Execute PowerShell 7 (`pwsh`) on the runner to parse AST tokens via `[System.Management.Automation.Language.Parser]::ParseFile`.
  - *Why*: Catches missing brackets, malformed parameters, and syntax errors without requiring live Windows Package Manager execution in headless CI environments.
  - *Alternatives Considered*: PSScriptAnalyzer module—viable, but AST parsing is zero-dependency, ultra-fast (<2s), and directly mirrors the repository's contributing guidelines in `README.md`.

---

### 4. Technical Architecture & Workflow Mapping

#### System Architecture Diagram

```
                 ┌─────────────────────────────────────────────────────────┐
                 │                GitHub Event Triggers                    │
                 └───────────────────────────┬─────────────────────────────┘
                                             │
                       ┌─────────────────────┴─────────────────────┐
                       ▼                                           ▼
             Push / Pull Request                               Tag: v*.*.*
         ┌─────────────────────────┐                   ┌─────────────────────────┐
         │       ci.yml Job        │                   │     release.yml Job     │
         │  (ubuntu & windows)     │                   │     (windows-latest)    │
         └─────────────┬───────────┘                   └───────────┬─────────────┘
                       │                                           │
         ┌─────────────┴─────────────┐                 ┌───────────┴─────────────┐
         ▼                           ▼                 ▼                         ▼
  Frontend & AST              Cargo Check        Setup Node & Rust       Tauri v2 Build
 ┌────────────────┐         ┌──────────────┐    ┌─────────────────┐    ┌─────────────────┐
 │ Node.js Lint   │         │ Cargo Check  │    │ Node 20 + Rust  │    │ @tauri-apps/cli │
 │ Vite Build     │         │ Rust fmt     │    │ Restore Caches  │    │ Compile .msi    │
 │ Pwsh AST Parse │         └──────────────┘    └─────────────────┘    │ Compile .exe    │
 │ JSON Schema    │                                                    └────────┬────────┘
 └────────────────┘                                                             │
                                                                       ┌────────┴────────┐
                                                                       ▼                 ▼
                                                                Generate SHA256   GitHub Release
                                                                Checksum Hashes   Publish Assets
```

#### Planned Workflow Files & Responsibilities

1. **`.github/workflows/ci.yml`**:
   - **`lint-and-build` (ubuntu-latest)**:
     - Actions: `actions/checkout@v4`, `actions/setup-node@v4` with `cache: 'npm'`.
     - Commands: `npm ci`, `npm run lint` (`tsc --noEmit`), `npm run build`.
   - **`validate-scripts` (ubuntu-latest or windows-latest)**:
     - Validates `packages.json` parsing.
     - Tests PowerShell AST: parses `Winget-Install-Packages.ps1` and `Winget-Install-Packages-GUI.ps1`.
   - **`check-tauri` (windows-latest)**:
     - Sets up Rust toolchain and WebView2 pre-requisites.
     - Runs `cargo check --manifest-path src-tauri/Cargo.toml`.

2. **`.github/workflows/release.yml`**:
   - **`build-tauri-release` (windows-latest)**:
     - Permissions: `contents: write`.
     - Actions: `actions/checkout@v4`, `actions/setup-node@v4`, `dtolnay/rust-toolchain@stable`, `swatinem/rust-cache@v2`.
     - Runs `npm ci` and `npm run tauri:build`.
     - Collects output `.msi` and `.exe` binaries from `src-tauri/target/release/bundle/`.
     - Generates `checksums.txt` with SHA-256 signatures.
     - Uses `softprops/action-gh-release@v2` to publish the release with assets and automated release notes.

3. **Documentation Updates**:
   - Add CI build status badge to `README.md`.
   - Update `todo.md` tracking the CI/CD integration.
