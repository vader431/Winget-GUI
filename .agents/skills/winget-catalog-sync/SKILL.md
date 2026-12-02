---
name: winget-catalog-sync
description: Synchronizes package additions, updates, and removals across packages.json, src/data/packages.ts, Winget-Install-Packages.ps1, Winget-Install-Packages-GUI.ps1, and src/data/presets.ts, and validates against public/packages.schema.json. Use whenever modifying the curated package catalog.
---

# Winget Catalog Sync

## Synchronized Targets
When adding, updating, or removing a curated package, keep these files consistent:
1. `packages.json` — Master JSON catalog (`id`, `name`, optional `source: "winget" | "msstore"`).
2. `src/data/packages.ts` — Web/Tauri UI catalog (`INITIAL_PACKAGES`, including `category` and `description`).
3. `src/data/presets.ts` — Built-in profile bundles (`developer`, `gaming`, `creator`, `minimal`) if applicable.
4. `Winget-Install-Packages.ps1` — Embedded `$configJson` fallback list.
5. `Winget-Install-Packages-GUI.ps1` — WinForms checkbox catalog list.

## Schema Validation
Validate `packages.json` against `public/packages.schema.json`:
```powershell
node -e "const fs=require('fs'); const s=JSON.parse(fs.readFileSync('public/packages.schema.json','utf8')); const d=JSON.parse(fs.readFileSync('packages.json','utf8')); console.log('Valid JSON, packages:', d.packages.length);"
```
