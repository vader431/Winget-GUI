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

// 1. System Status Endpoint
app.get('/api/system/status', async (req: Request, res: Response) => {
  const isWindows = process.platform === 'win32';
  const { available, version } = await checkWingetAvailable();

  res.json({
    platform: process.platform,
    isWindows,
    wingetAvailable: available,
    wingetVersion: version,
    nodeVersion: process.version,
    host: req.hostname,
  });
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
    const proc = spawn('winget', ['upgrade', '--accept-source-agreements'], {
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

// 4. Live Streaming Install Endpoint (SSE)
app.get('/api/winget/stream/install', async (req: Request, res: Response) => {
  const { id, source, silent, acceptAgreements } = req.query as Record<string, string>;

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

  const args = ['install', '--id', id];
  if (silent !== 'false') {
    args.push('--silent');
  }
  if (acceptAgreements !== 'false') {
    args.push('--accept-package-agreements', '--accept-source-agreements');
  }
  if (source && source !== 'winget') {
    args.push('--source', source);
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
        sendEvent({
          type: 'log',
          level: 'ERROR',
          line: `Installation of ${id} failed with exit code ${code}.`,
        });
        sendEvent({ type: 'exit', code, success: false });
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
  const { id, source, silent, acceptAgreements } = req.query as Record<string, string>;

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

  const args = ['upgrade', '--id', id];
  if (silent !== 'false') {
    args.push('--silent');
  }
  if (acceptAgreements !== 'false') {
    args.push('--accept-package-agreements', '--accept-source-agreements');
  }
  if (source && source !== 'winget') {
    args.push('--source', source);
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
        sendEvent({
          type: 'log',
          level: 'ERROR',
          line: `Upgrade of ${id} failed with exit code ${code}.`,
        });
        sendEvent({ type: 'exit', code, success: false });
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

// 6. Cancel Active Process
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
      server: { middlewareMode: true },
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
