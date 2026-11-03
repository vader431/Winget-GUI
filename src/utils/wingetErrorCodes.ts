export interface WingetErrorInfo {
  code: number | string;
  hex: string;
  title: string;
  description: string;
  remediation: string[];
}

export function translateWingetExitCode(exitCode: number): WingetErrorInfo {
  const unsigned = exitCode >>> 0;
  const hex = `0x${unsigned.toString(16).toUpperCase()}`;

  switch (unsigned) {
    case 2316632137: // 0x8A150049
      return {
        code: exitCode,
        hex,
        title: 'Installer Execution Failed (MSI / Provider Error)',
        description:
          'The underlying application installer returned an error during execution.',
        remediation: [
          'If updating Epic Games Launcher or similar apps: Close the app completely from your Windows System Tray or Task Manager.',
          'Ensure the server or terminal is running with elevated Administrator privileges.',
          'Enable "--force" in Settings and re-try the upgrade.',
        ],
      };

    case 2316632151: // 0x8A150057
      return {
        code: exitCode,
        hex,
        title: 'Portable Package Uninstall / Replacement Failed',
        description:
          'Winget could not remove or overwrite the existing portable files/symlinks (e.g. ffmpeg.exe).',
        remediation: [
          'The portable binary is likely currently in use or locked by another process (e.g. yt-dlp, media player, terminal, or browser). Close applications using ffmpeg.',
          'Enable "--force" in Settings to instruct winget to overwrite locked portable links.',
          'Manually delete old files in %LOCALAPPDATA%\\Microsoft\\WinGet\\Packages\\yt-dlp.FFmpeg_* if corrupted.',
        ],
      };

    case 2316632099: // 0x8A150023
      return {
        code: exitCode,
        hex,
        title: 'Application is Currently Running',
        description:
          'The application you are trying to install or update is actively running.',
        remediation: [
          'Close the application and any associated background processes via Task Manager.',
          'Re-run the installation or upgrade once the application has exited.',
        ],
      };

    case 2316632107: // 0x8A15002B
      return {
        code: exitCode,
        hex,
        title: 'Installer Hash Mismatch',
        description:
          'The downloaded installer hash does not match the winget repository manifest.',
        remediation: [
          'The software vendor may have released a stealth update before the manifest was updated.',
          'Enable "--force" in Settings to bypass the hash check if you trust the source.',
        ],
      };

    case 2316632084: // 0x8A150014
      return {
        code: exitCode,
        hex,
        title: 'No Applicable Update Found',
        description:
          'The package version on the system is already up to date or cannot be updated via this manifest.',
        remediation: [
          'Run a fresh "Scan Updates" to refresh available upgrade versions.',
        ],
      };

    case 2316632118: // 0x8A150036
      return {
        code: exitCode,
        hex,
        title: 'Download Failed',
        description:
          'Winget could not download the installer payload from the publisher CDN.',
        remediation: [
          'Check your internet connection or firewall.',
          'The publisher download URL may be temporarily unreachable.',
        ],
      };

    case 2316632086: // 0x8A150016
      return {
        code: exitCode,
        hex,
        title: 'Agreements Not Accepted',
        description:
          'Package agreements or source agreements were required but not accepted.',
        remediation: [
          'Ensure "Auto-Accept Package & Source Agreements" is checked in Settings.',
        ],
      };

    case 1603:
      return {
        code: exitCode,
        hex: '0x00000643',
        title: 'Fatal MSI Installer Error (1603)',
        description:
          'Windows Installer encountered a fatal error during installation.',
        remediation: [
          'Close any running instances of the app.',
          'Run PowerShell or your dev server as Administrator.',
        ],
      };

    case 1618:
      return {
        code: exitCode,
        hex: '0x00000652',
        title: 'Another Installation Already Running (1618)',
        description:
          'Windows Installer is already running another setup process in the background.',
        remediation: [
          'Wait a moment for existing Windows updates or installs to complete.',
          'Open Task Manager and check for msiexec.exe processes.',
        ],
      };

    case 3010:
      return {
        code: exitCode,
        hex: '0x00000BC2',
        title: 'Success - Reboot Required',
        description:
          'The package was successfully installed or updated, but a system reboot is required.',
        remediation: ['Restart your PC to complete configuration.'],
      };

    default:
      return {
        code: exitCode,
        hex,
        title: `Winget Process Exited with Code ${exitCode}`,
        description: `Command returned exit code ${exitCode} (${hex}).`,
        remediation: [
          'Check the live log console above for detailed installer standard error output.',
          'Try enabling "--force" in Settings and ensuring terminal has Administrator privileges.',
        ],
      };
  }
}
