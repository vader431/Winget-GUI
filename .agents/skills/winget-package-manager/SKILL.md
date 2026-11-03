---
name: winget-package-manager
description: >-
  Procedures for managing, adding, removing, validating, and synchronizing software packages in the
  Winget-Install-Packages repository, including winget package discovery, source identification,
  and multi-file synchronization.
---

# Winget Package Manager Skill

Use this skill when adding, updating, removing, or validating packages in the `Winget-Install-Packages` repository.

---

## 1. Package Discovery & Verification

Before modifying package configurations, verify the package exists in the Windows Package Manager repository:

### Search for a Package
```powershell
winget search "<app_name_or_query>"
```

### Inspect Package Details
```powershell
winget show --id "<package_id>"
# For Microsoft Store packages:
winget show --id "<package_id>" --source msstore
```

### Determine Package Source
- **Default `winget`**: Standard packages (typically formatted as `Publisher.ApplicationName`, e.g., `Mozilla.Firefox`, `Git.Git`). Do **not** specify `"source"` (or omit it).
- **`msstore`**: Microsoft Store packages (typically 12-character alphanumeric Store Product IDs like `9PLM9XGG6VKS` for ChatGPT or `9NBLGGH30XJ3` for Xbox Accessories). Set `"source": "msstore"`.

---

## 2. Multi-File Synchronization

Package definitions are maintained in three locations within this workspace. When adding, modifying, or removing a package, **all three files must be synchronized**:

1. [packages.json](file:///e:/WindowsPowerShell/Winget-Install-Packages/packages.json) - External JSON configuration file.
2. [Winget-Install-Packages.ps1](file:///e:/WindowsPowerShell/Winget-Install-Packages/Winget-Install-Packages.ps1) - Embedded `$configJson` string at the top of the CLI script.
3. [Winget-Install-Packages-GUI.ps1](file:///e:/WindowsPowerShell/Winget-Install-Packages/Winget-Install-Packages-GUI.ps1) - Embedded `$configJson` string at the top of the WinForms script.

### Package JSON Schema
```json
{
  "id": "Vendor.PackageName",
  "name": "Display Name"
}
```
Or for Microsoft Store packages:
```json
{
  "id": "9XXXXXXXXXXX",
  "name": "Display Name",
  "source": "msstore"
}
```

---

## 3. Step-by-Step Workflow for Adding a Package

1. **Verify Package ID & Source**:
   Run `winget show --id "<id>"` to confirm availability.
2. **Update [packages.json](file:///e:/WindowsPowerShell/Winget-Install-Packages/packages.json)**:
   Add the entry alphabetically (or in logical sequence) to the `"packages"` array.
3. **Update [Winget-Install-Packages.ps1](file:///e:/WindowsPowerShell/Winget-Install-Packages/Winget-Install-Packages.ps1)**:
   Add the identical entry into the `$configJson` block.
4. **Update [Winget-Install-Packages-GUI.ps1](file:///e:/WindowsPowerShell/Winget-Install-Packages/Winget-Install-Packages-GUI.ps1)**:
   Add the identical entry into the `$configJson` block.
5. **Validate Syntax**:
   Run AST validation on all files:
   ```powershell
   # Validate JSON
   Get-Content .\packages.json | ConvertFrom-Json | Out-Null
   
   # Validate PowerShell syntax
   $errors = $null; $tokens = $null
   [System.Management.Automation.Language.Parser]::ParseFile("$PWD\Winget-Install-Packages.ps1", [ref]$tokens, [ref]$errors)
   [System.Management.Automation.Language.Parser]::ParseFile("$PWD\Winget-Install-Packages-GUI.ps1", [ref]$tokens, [ref]$errors)
   ```

---

## 4. Testing & Verification

### Test Single Package Install (Dry Run or Silent Install)
```powershell
winget install --id "<package_id>" --silent --accept-package-agreements --accept-source-agreements
```

### Test Update Scan
```powershell
winget upgrade --accept-source-agreements
```
