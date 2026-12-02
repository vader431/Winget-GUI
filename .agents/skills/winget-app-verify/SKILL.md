---
name: winget-app-verify
description: Runs the full multi-stack verification suite for Winget Package Manager (TypeScript lint, Vite production build, Tauri Rust cargo check, and PowerShell AST syntax validation). Use before committing or releasing changes.
---

# Winget App Verify

Run all checks across the Web, Tauri, and PowerShell stacks:

## 1. Web Frontend & TypeScript
```powershell
npm run lint
npm run build
```

## 2. Tauri v2 Rust Backend
```powershell
cargo check --manifest-path src-tauri/Cargo.toml
```

## 3. PowerShell Scripts AST Check
```powershell
pwsh -Command '$errors = 0; Get-ChildItem -Filter *.ps1 | ForEach-Object { $tokens = $null; $parseErrors = $null; [System.Management.Automation.Language.Parser]::ParseFile($_.FullName, [ref]$tokens, [ref]$parseErrors) | Out-Null; if ($parseErrors.Count -gt 0) { Write-Error "$($_.Name): $($parseErrors.Count) errors"; $errors += $parseErrors.Count } else { Write-Host "$($_.Name): OK" } }; if ($errors -gt 0) { exit 1 }'
```
