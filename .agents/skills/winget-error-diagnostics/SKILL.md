---
name: winget-error-diagnostics
description: Decodes Windows/Winget/MSIX/MSI exit codes and keeps error translation in src/utils/wingetErrorCodes.ts and server.ts (diagnoseWingetExitCode) synchronized. Use when troubleshooting winget failures or adding new exit code handlers.
---

# Winget Error Diagnostics

## Decoding an Unknown Exit Code
Convert signed 32-bit exit codes to unsigned hex and query Windows:
```powershell
pwsh -Command "[System.ComponentModel.Win32Exception]::new([int]0x80073D28).Message"
```

## Common Winget / Windows Exit Codes
| Signed | Unsigned | Hex | Meaning & Fix |
| :--- | :--- | :--- | :--- |
| `-2147009240` | `2147958056` | `0x80073D28` | `ERROR_INSTALL_ADMINISTRATOR_REQUIRED` — Use **Run as Admin** |
| `-2147009278` | `2147958018` | `0x80073D02` | `ERROR_PACKAGES_IN_USE` — Close running app & retry |
| `-2147024891` | `2147942405` | `0x80070005` | `E_ACCESSDENIED` — Run as Admin / check file locks |
| `-1978335159` | `2316632137` | `0x8A150049` | MSI install failed (e.g. Epic Games Launcher running) |
| `-1978335145` | `2316632151` | `0x8A150057` | Portable binary locked (e.g. `ffmpeg.exe`) |
| `1603` | `1603` | `0x00000643` | Fatal MSI error — Close app & run as Admin |
| `1618` | `1618` | `0x00000652` | Another `msiexec.exe` install is already running |

## Keeping Frontend & Backend in Sync
When adding a new exit code, update both:
1. `src/utils/wingetErrorCodes.ts` (`translateWingetExitCode`)
2. `server.ts` (`diagnoseWingetExitCode`)
