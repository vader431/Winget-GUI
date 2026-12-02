import express, { Request, Response } from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { spawn, ChildProcess } from 'child_process';
import path from 'path';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Track active child process for cancellation
let activeChildProcess: ChildProcess | null = null;

// Helper to check if winget is executable
async function checkWingetAvailable(): Promise<{ available: boolean; version: string | null }> {
  return new Promise((resolve) => {
    try {
      const proc = spawn('winget', ['--version'], {
        shell: true,
      });

      let stdout = '';
      proc.stdout.on('data', (d) => {
        stdout += d.toString();
      });

      proc.on('error', () => {
        resolve({ available: false, version: null });
      });

      proc.on('close', (code) => {
        if (code === 0 && stdout.trim()) {
          resolve({ available: true, version: stdout.trim() });
        } else {
          resolve({ available: false, version: null });
        }
      });
    } catch {
      resolve({ available: false, version: null });
    }
  });
}

// Helper to terminate conflicting processes on Windows
async function terminateProcess(processName: string): Promise<{ success: boolean; message: string }> {
  if (process.platform !== 'win32') {
    return { success: true, message: `Skipped: Host platform is ${process.platform}` };
  }
  return new Promise((resolve) => {
    try {
      const proc = spawn('taskkill', ['/F', '/IM', processName, '/T'], { shell: true });
      let output = '';
      proc.stdout.on('data', (d) => (output += d.toString()));
      proc.stderr.on('data', (d) => (output += d.toString()));
      proc.on('close', (code) => {
        resolve({
          success: code === 0 || code === 128, // 128 means process was not found, which is fine
          message: output.trim() || `taskkill exited with code ${code}`,
        });
      });
      proc.on('error', (err) => {
        resolve({ success: false, message: err.message });
      });
    } catch (e: any) {
      resolve({ success: false, message: e.message });
    }
  });
}

// Diagnose common winget exit codes
function diagnoseWingetExitCode(code: number | null, packageId?: string): { diagnosis: string; tips: string[] } {
  if (code === null || code === 0) {
    return { diagnosis: 'Success', tips: [] };
  }

  const unsigned = code >>> 0;
  const hex = `0x${unsigned.toString(16).toUpperCase()}`;
  const isEpic = packageId?.toLowerCase().includes('epicgames');
  const isFFmpeg = packageId?.toLowerCase().includes('ffmpeg');

  switch (unsigned) {
    case 2316632137: // 0x8A150049
      return {
        diagnosis: isEpic
          ? `Epic Games Launcher MSI Error (${hex} / APPINSTALLER_CLI_ERROR_MSI_INSTALL_FAILED). EpicGamesLauncher.exe is running in background.`
          : `Installer Execution Failed (${hex} / APPINSTALLER_CLI_ERROR_MSI_INSTALL_FAILED). The underlying installer returned an error.`,
        tips: [
          isEpic
            ? 'Epic Games Launcher is running in the background or system tray. Terminate EpicGamesLauncher.exe and retry.'
            : 'Close conflicting background processes or system tray icons for this application.',
          'Ensure the terminal or host process has elevated Administrator privileges.',
          'Enable "Force Execution (--force)" and "Auto-close conflicting processes" in Settings.',
        ],
      };

    case 2316632151: // 0x8A150057
      return {
        diagnosis: isFFmpeg
          ? `FFmpeg Portable Binary Locked (${hex} / APPINSTALLER_CLI_ERROR_PORTABLE_UNINSTALL_FAILED). ffmpeg.exe is locked by a process.`
          : `Portable Package Uninstall Failed (${hex} / APPINSTALLER_CLI_ERROR_PORTABLE_UNINSTALL_FAILED). Winget could not remove or overwrite existing portable binaries.`,
        tips: [
          'The portable binary (e.g. ffmpeg.exe) is in use or locked by another process (yt-dlp, browser, media player, terminal).',
          'Enable "--force" in Settings to force winget to overwrite locked portable links.',
          'If needed, manually clear old folder in %LOCALAPPDATA%\\Microsoft\\WinGet\\Packages\\yt-dlp.FFmpeg_*',
        ],
      };

    case 2316632099: // 0x8A150023
      return {
        diagnosis: `Application Currently Running (${hex} / APPINSTALLER_CLI_ERROR_INSTALL_PACKAGE_IN_USE).`,
        tips: [
          'Close the application from the Windows taskbar or Task Manager before installing/updating.',
        ],
      };

    case 2316632107: // 0x8A15002B
      return {
        diagnosis: `Installer Hash Mismatch (${hex} / APPINSTALLER_CLI_ERROR_HASH_MISMATCH).`,
        tips: [
          'The publisher updated the download package before the winget manifest was refreshed.',
          'Enable "--force" in Settings to bypass the hash validation check.',
        ],
      };

    case 2316632084: // 0x8A150014
      return {
        diagnosis: `No Applicable Update Found (${hex} / APPINSTALLER_CLI_ERROR_UPDATE_NOT_APPLICABLE).`,
        tips: [
          'The package on the machine is already at the latest compatible version.',
        ],
      };

    case 2316632086: // 0x8A150016
      return {
        diagnosis: `Agreements Not Accepted (${hex} / APPINSTALLER_CLI_ERROR_AGREEMENTS_NOT_ACCEPTED).`,
        tips: [
          'Ensure "Auto-Accept Package & Source Agreements" is enabled in Settings.',
        ],
      };

    case 2147958056: // 0x80073D28
      return {
        diagnosis: `Administrator Privileges Required (${hex} / ERROR_INSTALL_ADMINISTRATOR_REQUIRED).`,
        tips: [
          'This package requires elevated Administrator privileges to install or upgrade.',
          'Restart your terminal/dev server or the desktop app as Administrator and retry.',
        ],
      };

    case 2147958018: // 0x80073D02
      return {
        diagnosis: `Package Resources In Use (${hex} / ERROR_PACKAGES_IN_USE).`,
        tips: [
          'Close the application completely (including system tray/background processes) and retry.',
        ],
      };

    case 2147942405: // 0x80070005
      return {
        diagnosis: `Access Denied (${hex} / E_ACCESSDENIED).`,
        tips: [
          'Run the terminal or desktop app as Administrator.',
        ],
      };

    case 1603:
      return {
        diagnosis: `Windows Installer Fatal Error (1603 / ERROR_INSTALL_FAILURE).`,
        tips: [
          'Close all running instances of the application.',
          'Run terminal as Administrator.',
        ],
      };

    default:
      return {
        diagnosis: `Process exited with code ${code} (${hex}).`,
        tips: [
          'Check the real standard error lines above for specific installer messages.',
          'Enable "--force" in Settings or ensure terminal is running as Administrator.',
        ],
      };
  }
}

// Kill Process Endpoint
app.post('/api/system/kill-process', async (req: Request, res: Response) => {
  const { processName } = req.body;
  if (!processName) {
    res.status(400).json({ success: false, error: 'Missing processName' });
    return;
  }
  const result = await terminateProcess(processName);
  res.json(result);
});


// Helper to check if current process has Administrator privileges on Windows
async function checkIsAdmin(): Promise<boolean> {
  if (process.platform !== 'win32') return false;
  return new Promise((resolve) => {
    try {
      const proc = spawn('net', ['session'], { shell: true });
      proc.on('error', () => resolve(false));
      proc.on('close', (code) => resolve(code === 0));
    } catch {
      resolve(false);
    }
  });
}

// 1. System Status Endpoint
app.get('/api/system/status', async (req: Request, res: Response) => {
  const isWindows = process.platform === 'win32';
  const [{ available, version }, isAdmin] = await Promise.all([
    checkWingetAvailable(),
    checkIsAdmin(),
  ]);

  res.json({
    platform: process.platform,
    isWindows,
    wingetAvailable: available,
    wingetVersion: version,
    nodeVersion: process.version,
    host: req.hostname,
    isAdmin,
  });
});

// Relaunch Express Dev Server with Administrator privileges (UAC prompt)
app.post('/api/system/elevate', async (_req: Request, res: Response) => {
  if (process.platform !== 'win32') {
    res.status(400).json({ success: false, message: 'Elevation is only supported on Windows.' });
    return;
  }

  const cwd = process.cwd().replace(/'/g, "''");
  const psCommand = `Start-Process powershell -ArgumentList '-NoExit','-Command','Set-Location ''${cwd}''; npm run dev' -Verb RunAs`;

  try {
    const proc = spawn('powershell', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', psCommand], {
      shell: false,
    });

    proc.on('error', (err) => {
      res.status(500).json({ success: false, message: err.message });
    });

    proc.on('close', (code) => {
      if (code === 0) {
        res.json({
          success: true,
          message: 'Elevated server launched in a new Administrator PowerShell window. Closing non-elevated instance...',
        });
        setTimeout(() => process.exit(0), 600);
      } else {
        res.json({
          success: false,
          message: 'UAC elevation was cancelled or failed.',
        });
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 2. Parse winget upgrade tabular output
function parseWingetUpgradeOutput(output: string) {
  const lines = output.split(/\r?\n/);
  let headerIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    if (/^\s*Name\s+Id\s+Version\s+Available\s+Source\s*$/i.test(lines[i])) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex < 0) {
    return [];
  }

  const header = lines[headerIndex];
  const idStart = header.indexOf('Id');
  const versionStart = header.indexOf('Version');
  const availableStart = header.indexOf('Available');
  const sourceStart = header.indexOf('Source');
  const updates: Array<{
    name: string;
    id: string;
    version: string;
    available: string;
    source: string;
  }> = [];

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || !line.trim() || /^\s*-+\s*$/.test(line) || /^\d+\s+upgrades?\s+available/i.test(line)) {
      continue;
    }

    if (line.length <= sourceStart) {
      continue;
    }

    const name = line.substring(0, idStart).trim();
    const id = line.substring(idStart, versionStart).trim();
    const version = line.substring(versionStart, availableStart).trim();
    const available = line.substring(availableStart, sourceStart).trim();
    const source = line.substring(sourceStart).trim();

    if (name && id && available) {
      updates.push({
        name,
        id,
        version,
        available,
        source: source || 'winget',
      });
    }
  }

  return updates;
}

// Helper to parse winget list tabular output for installed applications
function parseWingetListOutput(output: string) {
  const lines = output.split(/\r?\n/);
  let headerIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    if (/^\s*Name\s+Id\s+Version/i.test(lines[i])) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex < 0) {
    return [];
  }

  const header = lines[headerIndex];
  const idStart = header.indexOf('Id');
  const versionStart = header.indexOf('Version');
  const availableStart = header.indexOf('Available');
  const sourceStart = header.indexOf('Source');
  const packages: Array<{
    name: string;
    id: string;
    version: string;
    available?: string;
    source: string;
  }> = [];

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || !line.trim() || /^\s*-+\s*$/.test(line)) {
      continue;
    }

    if (line.length <= idStart) {
      continue;
    }

    const name = line.substring(0, idStart).trim();
    let id = '';
    let version = '';
    let available = '';
    let source = '';

    if (versionStart > idStart && line.length >= idStart) {
      id = line.substring(idStart, Math.min(line.length, versionStart)).trim();
    }

    if (availableStart > 0 && availableStart > versionStart && line.length >= versionStart) {
      version = line.substring(versionStart, Math.min(line.length, availableStart)).trim();
      if (sourceStart > 0 && sourceStart > availableStart && line.length >= availableStart) {
        available = line.substring(availableStart, Math.min(line.length, sourceStart)).trim();
        if (line.length >= sourceStart) {
          source = line.substring(sourceStart).trim();
        }
      } else if (line.length >= availableStart) {
        available = line.substring(availableStart).trim();
      }
    } else if (sourceStart > 0 && sourceStart > versionStart && line.length >= versionStart) {
      version = line.substring(versionStart, Math.min(line.length, sourceStart)).trim();
      if (line.length >= sourceStart) {
        source = line.substring(sourceStart).trim();
      }
    } else if (line.length >= versionStart) {
      version = line.substring(versionStart).trim();
    }

    if (name && (id || version)) {
      const finalSource = source || 'winget';
      if (finalSource.toLowerCase() === 'winget') {
        packages.push({
          name,
          id: id || name,
          version: version || 'Installed',
          available: available || undefined,
          source: 'winget',
        });
      }
    }
  }

  return packages;
}

// Scan Installed Applications Endpoint (Real Winget Execution)
app.get('/api/winget/installed', async (req: Request, res: Response) => {
  const isWindows = process.platform === 'win32';
  const { available } = await checkWingetAvailable();

  if (!available) {
    return res.status(200).json({
      success: false,
      wingetAvailable: false,
      isWindows,
      packages: [],
      error: isWindows
        ? 'Windows Package Manager (winget) was not found in PATH.'
        : `Winget is only available on Windows systems (Current host: ${process.platform}). Use the generated PowerShell script on Windows.`,
    });
  }

  try {
    const proc = spawn('winget', ['list', '--source', 'winget', '--accept-source-agreements'], {
      shell: true,
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    proc.on('close', (code) => {
      const packages = parseWingetListOutput(stdout);
      res.json({
        success: code === 0,
        exitCode: code,
        wingetAvailable: true,
        packages,
        rawOutput: stdout || stderr,
      });
    });

    proc.on('error', (err) => {
      res.status(500).json({
        success: false,
        error: err.message,
        packages: [],
      });
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message,
      packages: [],
    });
  }
});

// 3. Scan Updates Endpoint (Real Winget Execution)
app.get('/api/winget/scan', async (req: Request, res: Response) => {
  const isWindows = process.platform === 'win32';
  const { available } = await checkWingetAvailable();

  if (!available) {
    return res.status(200).json({
      success: false,
      wingetAvailable: false,
      isWindows,
      updates: [],
      error: isWindows
        ? 'Windows Package Manager (winget) was not found in PATH.'
        : `Winget is only available on Windows systems (Current host: ${process.platform}). Use the generated PowerShell script on Windows.`,
    });
  }

  try {
    const proc = spawn('winget', ['upgrade', '--accept-source-agreements', '--include-unknown'], {
      shell: true,
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    proc.on('close', (code) => {
      const updates = parseWingetUpgradeOutput(stdout);
      res.json({
        success: code === 0,
        exitCode: code,
        wingetAvailable: true,
        updates,
        rawOutput: stdout || stderr,
      });
    });

    proc.on('error', (err) => {
      res.status(500).json({
        success: false,
        error: err.message,
        updates: [],
      });
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message,
      updates: [],
    });
  }
});

// Winget Pinning Endpoints (list, add, remove)
app.get('/api/winget/pins', async (_req: Request, res: Response) => {
  const { available } = await checkWingetAvailable();
  if (!available) {
    res.json({ success: false, pinnedIds: [] });
    return;
  }

  try {
    const proc = spawn('winget', ['pin', 'list', '--accept-source-agreements'], { shell: true });
    let stdout = '';
    proc.stdout.on('data', (d) => (stdout += d.toString()));
    proc.on('close', () => {
      const lines = stdout.split(/\r?\n/);
      let headerIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (/^\s*Name\s+Id\s+Version/i.test(lines[i])) {
          headerIdx = i;
          break;
        }
      }
      const pinnedIds: string[] = [];
      if (headerIdx >= 0) {
        const header = lines[headerIdx];
        const idStart = header.indexOf('Id');
        const verStart = header.indexOf('Version');
        for (let i = headerIdx + 1; i < lines.length; i++) {
          const line = lines[i];
          if (!line || !line.trim() || /^\s*-+\s*$/.test(line) || line.length <= idStart) continue;
          const id = line.substring(idStart, verStart > idStart ? verStart : line.length).trim();
          if (id) pinnedIds.push(id);
        }
      }
      res.json({ success: true, pinnedIds });
    });
    proc.on('error', () => res.json({ success: false, pinnedIds: [] }));
  } catch {
    res.json({ success: false, pinnedIds: [] });
  }
});

app.post('/api/winget/pin', async (req: Request, res: Response) => {
  const { id } = req.body as { id?: string };
  if (!id) {
    res.status(400).json({ success: false, message: 'Missing package id' });
    return;
  }
  try {
    const proc = spawn('winget', ['pin', 'add', '--id', `"${id}"`, '--accept-source-agreements'], { shell: true });
    let output = '';
    proc.stdout.on('data', (d) => (output += d.toString()));
    proc.stderr.on('data', (d) => (output += d.toString()));
    proc.on('close', (code) => {
      res.json({ success: code === 0, exitCode: code, message: output.trim() });
    });
    proc.on('error', (err) => res.status(500).json({ success: false, message: err.message }));
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/winget/unpin', async (req: Request, res: Response) => {
  const { id } = req.body as { id?: string };
  if (!id) {
    res.status(400).json({ success: false, message: 'Missing package id' });
    return;
  }
  try {
    const proc = spawn('winget', ['pin', 'remove', '--id', `"${id}"`, '--accept-source-agreements'], { shell: true });
    let output = '';
    proc.stdout.on('data', (d) => (output += d.toString()));
    proc.stderr.on('data', (d) => (output += d.toString()));
    proc.on('close', (code) => {
      res.json({ success: code === 0, exitCode: code, message: output.trim() });
    });
    proc.on('error', (err) => res.status(500).json({ success: false, message: err.message }));
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Helper to parse winget search tabular output
function parseWingetSearchOutput(output: string) {
  const lines = output.split(/\r?\n/);
  let headerIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    if (/^\s*Name\s+Id\s+Version/i.test(lines[i])) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex < 0) {
    return [];
  }

  const header = lines[headerIndex];
  const idStart = header.indexOf('Id');
  const versionStart = header.indexOf('Version');
  const matchStart = header.indexOf('Match');
  const sourceStart = header.indexOf('Source');
  const results: Array<{
    name: string;
    id: string;
    version: string;
    match?: string;
    source: string;
  }> = [];

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (
      !line ||
      !line.trim() ||
      /^\s*-+\s*$/.test(line) ||
      line.trim().startsWith('<additional entries') ||
      line.trim().startsWith('No package found')
    ) {
      continue;
    }

    if (line.length <= idStart) {
      continue;
    }

    const name = line.substring(0, idStart).trim();
    let id = '';
    let version = '';
    let matchField = '';
    let source = '';

    if (versionStart > idStart && line.length >= idStart) {
      id = line.substring(idStart, Math.min(line.length, versionStart)).trim();
    }

    if (matchStart > 0 && matchStart > versionStart) {
      if (line.length >= versionStart) {
        version = line.substring(versionStart, Math.min(line.length, matchStart)).trim();
      }
      if (sourceStart > 0 && sourceStart > matchStart && line.length >= matchStart) {
        matchField = line.substring(matchStart, Math.min(line.length, sourceStart)).trim();
        if (line.length >= sourceStart) {
          source = line.substring(sourceStart).trim();
        }
      } else if (line.length >= matchStart) {
        matchField = line.substring(matchStart).trim();
      }
    } else if (sourceStart > 0 && sourceStart > versionStart) {
      if (line.length >= versionStart) {
        version = line.substring(versionStart, Math.min(line.length, sourceStart)).trim();
      }
      if (line.length >= sourceStart) {
        source = line.substring(sourceStart).trim();
      }
    } else if (line.length >= versionStart) {
      version = line.substring(versionStart).trim();
    }

    if (name && id) {
      results.push({
        name,
        id,
        version: version || 'Latest',
        match: matchField || undefined,
        source: source || 'winget',
      });
    }
  }

  return results;
}

// Live Winget Search Endpoint
app.get('/api/winget/search', async (req: Request, res: Response) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const count = typeof req.query.count === 'string' ? parseInt(req.query.count, 10) || 20 : 20;

  if (!query) {
    res.json({ success: true, results: [] });
    return;
  }

  const isWindows = process.platform === 'win32';
  const { available } = await checkWingetAvailable();

  if (!available) {
    res.status(200).json({
      success: false,
      wingetAvailable: false,
      isWindows,
      results: [],
      error: isWindows
        ? 'Windows Package Manager (winget) was not found in PATH.'
        : `Winget is only available on Windows systems (Current host: ${process.platform}).`,
    });
    return;
  }

  try {
    const proc = spawn('winget', ['search', query, '--accept-source-agreements', '--count', String(count)], {
      shell: true,
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    proc.on('close', (code) => {
      const results = parseWingetSearchOutput(stdout);
      res.json({
        success: true,
        exitCode: code,
        wingetAvailable: true,
        results,
        rawOutput: stdout || stderr,
      });
    });

    proc.on('error', (err) => {
      res.status(500).json({
        success: false,
        error: err.message,
        results: [],
      });
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message,
      results: [],
    });
  }
});

// 4. Live Streaming Install Endpoint (SSE)
app.get('/api/winget/stream/install', async (req: Request, res: Response) => {
  const { id, source, silent, acceptAgreements, force, includeUnknown, closeConflicting, overrideArgs } = req.query as Record<string, string>;

  if (!id) {
    res.status(400).send('Missing package id');
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendEvent = (data: Record<string, any>) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const isWindows = process.platform === 'win32';
  const { available } = await checkWingetAvailable();

  if (!available) {
    sendEvent({
      type: 'log',
      level: 'ERROR',
      line: isWindows
        ? 'Windows Package Manager (winget) was not found in PATH on this system.'
        : `Live winget execution requires Windows (Current server runtime: ${process.platform}).`,
    });
    sendEvent({
      type: 'exit',
      code: 1,
      success: false,
      message: 'winget binary not available on host.',
    });
    res.end();
    return;
  }

  // Auto-close conflicting processes if requested (e.g. EpicGamesLauncher.exe, ffmpeg.exe)
  if (closeConflicting !== 'false') {
    const lowerId = id.toLowerCase();
    if (lowerId.includes('epicgames')) {
      sendEvent({
        type: 'log',
        level: 'INFO',
        line: 'Checking and terminating background EpicGamesLauncher.exe to prevent MSI lock (exit code 2316632137)...',
      });
      await terminateProcess('EpicGamesLauncher.exe');
      await terminateProcess('EpicWebHelper.exe');
    } else if (lowerId.includes('ffmpeg')) {
      sendEvent({
        type: 'log',
        level: 'INFO',
        line: 'Checking and terminating background ffmpeg.exe to prevent portable uninstall lock (exit code 2316632151)...',
      });
      await terminateProcess('ffmpeg.exe');
    }
  }

  const args = ['install', '--id', id];
  if (silent !== 'false') {
    args.push('--silent');
  }
  if (acceptAgreements !== 'false') {
    args.push('--accept-package-agreements', '--accept-source-agreements');
  }
  if (force === 'true') {
    args.push('--force');
  }
  if (includeUnknown === 'true') {
    args.push('--include-unknown');
  }
  if (source && source !== 'winget') {
    args.push('--source', source);
  }
  if (overrideArgs && overrideArgs.trim()) {
    args.push('--override', overrideArgs.trim());
  }

  sendEvent({
    type: 'log',
    level: 'INFO',
    line: `Executing live system command: winget ${args.join(' ')}`,
  });

  try {
    const child = spawn('winget', args, {
      shell: true,
    });
    activeChildProcess = child;

    child.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      const lines = text.split(/\r?\n/).filter((l: string) => l.trim().length > 0);
      for (const line of lines) {
        sendEvent({ type: 'log', level: 'INFO', line });
      }
    });

    child.stderr.on('data', (chunk) => {
      const text = chunk.toString();
      const lines = text.split(/\r?\n/).filter((l: string) => l.trim().length > 0);
      for (const line of lines) {
        sendEvent({ type: 'log', level: 'WARNING', line });
      }
    });

    child.on('error', (err) => {
      sendEvent({
        type: 'log',
        level: 'ERROR',
        line: `Process execution error: ${err.message}`,
      });
      sendEvent({ type: 'exit', code: 1, success: false });
      activeChildProcess = null;
      res.end();
    });

    child.on('close', (code) => {
      activeChildProcess = null;
      if (code === 0) {
        sendEvent({
          type: 'log',
          level: 'SUCCESS',
          line: `Package ${id} installed successfully with exit code 0.`,
        });
        sendEvent({ type: 'exit', code: 0, success: true });
      } else {
        const { diagnosis, tips } = diagnoseWingetExitCode(code, id);
        sendEvent({
          type: 'log',
          level: 'ERROR',
          line: `Installation of ${id} failed with exit code ${code} (${diagnosis})`,
          details: tips,
        });
        sendEvent({ type: 'exit', code, success: false, details: tips });
      }
      res.end();
    });

    req.on('close', () => {
      if (activeChildProcess) {
        try {
          activeChildProcess.kill();
        } catch {}
        activeChildProcess = null;
      }
    });
  } catch (err: any) {
    sendEvent({
      type: 'log',
      level: 'ERROR',
      line: `Failed to spawn process: ${err.message}`,
    });
    sendEvent({ type: 'exit', code: 1, success: false });
    res.end();
  }
});

// 5. Live Streaming Upgrade Endpoint (SSE)
app.get('/api/winget/stream/upgrade', async (req: Request, res: Response) => {
  const { id, source, silent, acceptAgreements, force, includeUnknown, closeConflicting, overrideArgs } = req.query as Record<string, string>;

  if (!id) {
    res.status(400).send('Missing package id');
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendEvent = (data: Record<string, any>) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const isWindows = process.platform === 'win32';
  const { available } = await checkWingetAvailable();

  if (!available) {
    sendEvent({
      type: 'log',
      level: 'ERROR',
      line: isWindows
        ? 'Windows Package Manager (winget) was not found in PATH on this system.'
        : `Live winget upgrade requires Windows (Current server runtime: ${process.platform}).`,
    });
    sendEvent({ type: 'exit', code: 1, success: false });
    res.end();
    return;
  }

  // Auto-close conflicting processes if requested (e.g. EpicGamesLauncher.exe, ffmpeg.exe)
  if (closeConflicting !== 'false') {
    const lowerId = id.toLowerCase();
    if (lowerId.includes('epicgames')) {
      sendEvent({
        type: 'log',
        level: 'INFO',
        line: 'Checking and terminating background EpicGamesLauncher.exe to prevent MSI upgrade lock (exit code 2316632137)...',
      });
      await terminateProcess('EpicGamesLauncher.exe');
      await terminateProcess('EpicWebHelper.exe');
    } else if (lowerId.includes('ffmpeg')) {
      sendEvent({
        type: 'log',
        level: 'INFO',
        line: 'Checking and terminating background ffmpeg.exe to prevent portable link overwrite lock (exit code 2316632151)...',
      });
      await terminateProcess('ffmpeg.exe');
    }
  }

  const args = ['upgrade', '--id', id];
  if (silent !== 'false') {
    args.push('--silent');
  }
  if (acceptAgreements !== 'false') {
    args.push('--accept-package-agreements', '--accept-source-agreements');
  }
  if (force === 'true') {
    args.push('--force');
  }
  if (includeUnknown === 'true') {
    args.push('--include-unknown');
  }
  if (source && source !== 'winget') {
    args.push('--source', source);
  }
  if (overrideArgs && overrideArgs.trim()) {
    args.push('--override', overrideArgs.trim());
  }

  sendEvent({
    type: 'log',
    level: 'INFO',
    line: `Executing live system command: winget ${args.join(' ')}`,
  });

  try {
    const child = spawn('winget', args, {
      shell: true,
    });
    activeChildProcess = child;

    child.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      const lines = text.split(/\r?\n/).filter((l: string) => l.trim().length > 0);
      for (const line of lines) {
        sendEvent({ type: 'log', level: 'INFO', line });
      }
    });

    child.stderr.on('data', (chunk) => {
      const text = chunk.toString();
      const lines = text.split(/\r?\n/).filter((l: string) => l.trim().length > 0);
      for (const line of lines) {
        sendEvent({ type: 'log', level: 'WARNING', line });
      }
    });

    child.on('close', (code) => {
      activeChildProcess = null;
      if (code === 0) {
        sendEvent({
          type: 'log',
          level: 'SUCCESS',
          line: `Package ${id} upgraded successfully with exit code 0.`,
        });
        sendEvent({ type: 'exit', code: 0, success: true });
      } else {
        const { diagnosis, tips } = diagnoseWingetExitCode(code, id);
        sendEvent({
          type: 'log',
          level: 'ERROR',
          line: `Upgrade of ${id} failed with exit code ${code} (${diagnosis})`,
          details: tips,
        });
        sendEvent({ type: 'exit', code, success: false, details: tips });
      }
      res.end();
    });

    req.on('close', () => {
      if (activeChildProcess) {
        try {
          activeChildProcess.kill();
        } catch {}
        activeChildProcess = null;
      }
    });
  } catch (err: any) {
    sendEvent({
      type: 'log',
      level: 'ERROR',
      line: `Failed to spawn process: ${err.message}`,
    });
    sendEvent({ type: 'exit', code: 1, success: false });
    res.end();
  }
});

// 6. Live Streaming Uninstall Endpoint (SSE)
app.get('/api/winget/stream/uninstall', async (req: Request, res: Response) => {
  const { id, source, silent, acceptAgreements, force, closeConflicting, overrideArgs } = req.query as Record<string, string>;

  if (!id) {
    res.status(400).send('Missing package id');
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendEvent = (data: Record<string, any>) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const isWindows = process.platform === 'win32';
  const { available } = await checkWingetAvailable();

  if (!available) {
    sendEvent({
      type: 'log',
      level: 'ERROR',
      line: isWindows
        ? 'Windows Package Manager (winget) was not found in PATH on this system.'
        : `Live winget uninstall requires Windows (Current server runtime: ${process.platform}).`,
    });
    sendEvent({ type: 'exit', code: 1, success: false });
    res.end();
    return;
  }

  // Auto-close conflicting processes if requested (e.g. EpicGamesLauncher.exe, ffmpeg.exe)
  if (closeConflicting !== 'false') {
    const lowerId = id.toLowerCase();
    if (lowerId.includes('epicgames')) {
      sendEvent({
        type: 'log',
        level: 'INFO',
        line: 'Checking and terminating background EpicGamesLauncher.exe to prevent MSI lock...',
      });
      await terminateProcess('EpicGamesLauncher.exe');
      await terminateProcess('EpicWebHelper.exe');
    } else if (lowerId.includes('ffmpeg')) {
      sendEvent({
        type: 'log',
        level: 'INFO',
        line: 'Checking and terminating background ffmpeg.exe to prevent portable file lock...',
      });
      await terminateProcess('ffmpeg.exe');
    }
  }

  const args = ['uninstall', '--id', id];
  if (silent !== 'false') {
    args.push('--silent');
  }
  if (acceptAgreements !== 'false') {
    args.push('--accept-source-agreements');
  }
  if (force === 'true') {
    args.push('--force');
  }
  if (source && source !== 'winget') {
    args.push('--source', source);
  }
  if (overrideArgs && overrideArgs.trim()) {
    args.push('--override', overrideArgs.trim());
  }

  sendEvent({
    type: 'log',
    level: 'INFO',
    line: `Executing live system command: winget ${args.join(' ')}`,
  });

  try {
    const child = spawn('winget', args, {
      shell: true,
    });
    activeChildProcess = child;

    child.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      const lines = text.split(/\r?\n/).filter((l: string) => l.trim().length > 0);
      for (const line of lines) {
        sendEvent({ type: 'log', level: 'INFO', line });
      }
    });

    child.stderr.on('data', (chunk) => {
      const text = chunk.toString();
      const lines = text.split(/\r?\n/).filter((l: string) => l.trim().length > 0);
      for (const line of lines) {
        sendEvent({ type: 'log', level: 'WARNING', line });
      }
    });

    child.on('close', (code) => {
      activeChildProcess = null;
      if (code === 0) {
        sendEvent({
          type: 'log',
          level: 'SUCCESS',
          line: `Package ${id} uninstalled successfully with exit code 0.`,
        });
        sendEvent({ type: 'exit', code: 0, success: true });
      } else {
        const { diagnosis, tips } = diagnoseWingetExitCode(code, id);
        sendEvent({
          type: 'log',
          level: 'ERROR',
          line: `Uninstall of ${id} failed with exit code ${code} (${diagnosis})`,
          details: tips,
        });
        sendEvent({ type: 'exit', code, success: false, details: tips });
      }
      res.end();
    });

    req.on('close', () => {
      if (activeChildProcess) {
        try {
          activeChildProcess.kill();
        } catch {}
        activeChildProcess = null;
      }
    });
  } catch (err: any) {
    sendEvent({
      type: 'log',
      level: 'ERROR',
      line: `Failed to spawn process: ${err.message}`,
    });
    sendEvent({ type: 'exit', code: 1, success: false });
    res.end();
  }
});

// 7. Cancel Active Process
app.post('/api/winget/cancel', (req: Request, res: Response) => {
  if (activeChildProcess) {
    try {
      activeChildProcess.kill();
      activeChildProcess = null;
      res.json({ success: true, message: 'Active winget process terminated.' });
    } catch (e: any) {
      res.json({ success: false, error: e.message });
    }
  } else {
    res.json({ success: true, message: 'No active winget process.' });
  }
});

// Vite Middleware integration in dev, static serving in prod
async function setupServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve('dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve('dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        watch: {
          ignored: [
            '**/src-tauri/target/**',
            '**/src-tauri/**',
            '**/.git/**',
          ],
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Winget GUI server running live at http://0.0.0.0:${PORT}`);
  });
}

setupServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
