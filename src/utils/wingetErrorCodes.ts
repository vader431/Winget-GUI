export interface WingetErrorInfo {
  code: number | string;
  hex: string;
  title: string;
  description: string;
  remediation: string[];
  suggestedKillProcess?: string;
  quickActionLabel?: string;
}

export function translateWingetExitCode(exitCode: number, packageId?: string): WingetErrorInfo {
  const unsigned = exitCode >>> 0;
  const hex = `0x${unsigned.toString(16).toUpperCase()}`;

  const isEpic = packageId?.toLowerCase().includes('epicgames');
  const isFFmpeg = packageId?.toLowerCase().includes('ffmpeg');

  switch (unsigned) {
    case 2316632137: // 0x8A150049
      return {
        code: exitCode,
        hex,
        title: isEpic
          ? 'Epic Games Launcher MSI Installer Failed (0x8A150049)'
          : 'Installer Execution Failed (MSI / Provider Error)',
        description: isEpic
          ? 'Epic Games Launcher is actively running in the background or system tray, locking installer files.'
          : 'The underlying application installer returned an error during execution.',
        remediation: [
          isEpic
            ? 'Close Epic Games Launcher completely from the Windows System Tray or Task Manager (terminate EpicGamesLauncher.exe).'
            : 'Close the conflicting application if it is open in the background or system tray.',
          'Ensure the terminal or application has elevated Administrator privileges.',
          'Enable "Force Execution (--force)" and "Auto-close conflicting processes" in Settings.',
        ],
        suggestedKillProcess: isEpic ? 'EpicGamesLauncher.exe' : undefined,
        quickActionLabel: isEpic ? 'Terminate Epic Games Launcher & Retry' : 'Retry with Force',
      };

    case 2316632151: // 0x8A150057
      return {
        code: exitCode,
        hex,
        title: isFFmpeg
          ? 'FFmpeg Portable Binary Locked (0x8A150057)'
          : 'Portable Package Uninstall / Replacement Failed',
        description:
          'Winget could not remove or overwrite the existing portable files/symlinks because the binary is locked by a running process.',
        remediation: [
          'The portable binary (ffmpeg.exe) is currently locked by a process (e.g. yt-dlp, browser, media player, or terminal).',
          'Enable "Force Execution (--force)" in Settings to instruct winget to overwrite locked links.',
          'Terminate any hanging ffmpeg.exe processes via Task Manager.',
        ],
        suggestedKillProcess: 'ffmpeg.exe',
        quickActionLabel: 'Terminate FFmpeg Processes & Retry',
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

    case 2147958056: // 0x80073D28
      return {
        code: exitCode,
        hex,
        title: 'Administrator Privileges Required (0x80073D28)',
        description:
          'The package installation or upgrade failed because Administrator privileges are required (ERROR_INSTALL_ADMINISTRATOR_REQUIRED).',
        remediation: [
          'Close this app/server and re-launch your terminal (or the Winget Package Manager desktop app) as Administrator.',
          'Right-click PowerShell / Terminal / Winget-GUI.exe and select "Run as administrator", then retry.',
        ],
      };

    case 2147958018: // 0x80073D02
      return {
        code: exitCode,
        hex,
        title: 'Package Resources Currently In Use (0x80073D02)',
        description:
          'The package could not be installed or updated because files or resources it modifies are currently in use (ERROR_PACKAGES_IN_USE).',
        remediation: [
          'Close the application completely (including background or system tray processes) and retry.',
          'Check Task Manager if a background process is still running.',
        ],
      };

    case 2147942405: // 0x80070005
      return {
        code: exitCode,
        hex,
        title: 'Access Denied (0x80070005)',
        description:
          'Windows denied access during installation or upgrade (E_ACCESSDENIED).',
        remediation: [
          'Run the terminal or desktop application as Administrator.',
          'Ensure no antivirus or file lock is blocking the installer.',
        ],
      };

    case 2316632081: // 0x8A150011
      return {
        code: exitCode,
        hex,
        title: 'No Applicable Installer Found (0x8A150011)',
        description:
          'Winget could not find an installer compatible with your system architecture or Windows version.',
        remediation: [
          'Check if the package supports your OS version and CPU architecture (x64/ARM64).',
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
