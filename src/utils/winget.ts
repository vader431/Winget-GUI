import { PackageItem, UpdatePackageItem, InstallOptions, WingetSearchResult } from '../types';

export function getWingetInstallCommand(pkg: PackageItem, options: InstallOptions): string {
  const parts: string[] = ['winget', 'install', '--id', `"${pkg.id}"`];
  if (options.silent) {
    parts.push('--silent');
  }
  if (options.acceptAgreements) {
    parts.push('--accept-package-agreements', '--accept-source-agreements');
  }
  if (options.force) {
    parts.push('--force');
  }
  if (options.includeUnknown) {
    parts.push('--include-unknown');
  }
  if (pkg.source && pkg.source !== 'winget') {
    parts.push('--source', pkg.source);
  }
  return parts.join(' ');
}

export function getWingetUpgradeCommand(pkg: UpdatePackageItem, options: InstallOptions): string {
  const parts: string[] = ['winget', 'upgrade', '--id', `"${pkg.id}"`];
  if (options.silent) {
    parts.push('--silent');
  }
  if (options.acceptAgreements) {
    parts.push('--accept-package-agreements', '--accept-source-agreements');
  }
  if (options.force) {
    parts.push('--force');
  }
  if (options.includeUnknown) {
    parts.push('--include-unknown');
  }
  if (pkg.source && pkg.source !== 'winget') {
    parts.push('--source', pkg.source);
  }
  return parts.join(' ');
}

export function getWingetUninstallCommand(pkg: { id: string; source?: string }, options: InstallOptions): string {
  const parts: string[] = ['winget', 'uninstall', '--id', `"${pkg.id}"`];
  if (options.silent) {
    parts.push('--silent');
  }
  if (options.acceptAgreements) {
    parts.push('--accept-source-agreements');
  }
  if (options.force) {
    parts.push('--force');
  }
  if (pkg.source && pkg.source !== 'winget') {
    parts.push('--source', pkg.source);
  }
  return parts.join(' ');
}

export function generatePowerShellUninstallScript(
  packages: Array<{ id: string; name: string; source?: string }>,
  options: InstallOptions
): string {
  const pkgListJson = JSON.stringify(
    {
      packages: packages.map((p) => {
        const item: Record<string, string> = { id: p.id, name: p.name };
        if (p.source && p.source !== 'winget') item.source = p.source;
        return item;
      }),
    },
    null,
    2
  );

  const silentFlag = options.silent ? ", '--silent'" : '';
  const agreeFlags = options.acceptAgreements ? ", '--accept-source-agreements'" : '';
  const forceFlag = options.force ? ", '--force'" : '';

  return [
    '# ============================================================',
    '# Winget Batch Uninstallation Script (Live Execution)',
    '# Generated from Winget Package Manager',
    `# Date: ${new Date().toISOString()}`,
    `# Total Packages: ${packages.length}`,
    '# ============================================================',
    '',
    "$ErrorActionPreference = 'Stop'",
    'Write-Host "Checking for Windows Package Manager (winget)..." -ForegroundColor Cyan',
    '',
    "if (-not (Get-Command -Name 'winget' -ErrorAction SilentlyContinue)) {",
    '    Write-Error "Windows Package Manager (winget) is not installed or not in PATH."',
    '    exit 1',
    '}',
    '',
    "$configJson = @'",
    pkgListJson,
    "'@",
    '',
    '$config = $configJson | ConvertFrom-Json',
    '$total = $config.packages.Count',
    '$succeeded = 0',
    '$failed = 0',
    '',
    'Write-Host "Starting batch uninstallation of $total package(s)..." -ForegroundColor Yellow',
    'Write-Host ""',
    '',
    'for ($i = 0; $i -lt $total; $i++) {',
    '    $pkg = $config.packages[$i]',
    '    $num = $i + 1',
    '    Write-Host "[$num/$total] Uninstalling $($pkg.name) ($($pkg.id))..." -ForegroundColor Yellow',
    `    $args = @('uninstall', '--id', $pkg.id${silentFlag}${agreeFlags}${forceFlag})`,
    "    if ($pkg.PSObject.Properties.Name -contains 'source' -and $pkg.source -and $pkg.source -ne 'winget') {",
    "        $args += @('--source', $pkg.source)",
    '    }',
    '',
    '    try {',
    '        & winget @args',
    '        if ($LASTEXITCODE -eq 0) {',
    '            Write-Host "  [OK] $($pkg.name) uninstalled successfully." -ForegroundColor Green',
    '            $succeeded++',
    '        } else {',
    '            Write-Host "  [FAIL] $($pkg.name) returned exit code $LASTEXITCODE." -ForegroundColor Red',
    '            $failed++',
    '        }',
    '    } catch {',
    '        Write-Host "  [ERROR] $($_.Exception.Message)" -ForegroundColor Red',
    '        $failed++',
    '    }',
    '    Write-Host ""',
    '}',
    '',
    'Write-Host "============================================================" -ForegroundColor Cyan',
    'Write-Host "Completed: $succeeded succeeded, $failed failed out of $total total." -ForegroundColor Cyan',
    'Write-Host "============================================================" -ForegroundColor Cyan',
  ].join('\n');
}

export function generatePowerShellScript(packages: PackageItem[], options: InstallOptions): string {
  const pkgListJson = JSON.stringify(
    {
      packages: packages.map(p => {
        const item: Record<string, string> = { id: p.id, name: p.name };
        if (p.source && p.source !== 'winget') item.source = p.source;
        return item;
      })
    },
    null,
    2
  );

  const silentFlag = options.silent ? ", '--silent'" : '';
  const agreeFlags = options.acceptAgreements ? ", '--accept-package-agreements', '--accept-source-agreements'" : '';
  const forceFlag = options.force ? ", '--force'" : '';
  const includeUnknownFlag = options.includeUnknown ? ", '--include-unknown'" : '';

  return [
    '# ============================================================',
    '# Winget Batch Installation Script (Live Execution)',
    '# Generated from Winget Package Installer GUI',
    `# Date: ${new Date().toISOString()}`,
    `# Total Packages: ${packages.length}`,
    '# ============================================================',
    '',
    "$ErrorActionPreference = 'Stop'",
    'Write-Host "Checking for Windows Package Manager (winget)..." -ForegroundColor Cyan',
    '',
    "if (-not (Get-Command -Name 'winget' -ErrorAction SilentlyContinue)) {",
    '    Write-Error "Windows Package Manager (winget) is not installed or not in PATH."',
    '    Write-Host "Please install \'App Installer\' from the Microsoft Store." -ForegroundColor Yellow',
    '    exit 1',
    '}',
    '',
    "$configJson = @'",
    pkgListJson,
    "'@",
    '',
    '$config = $configJson | ConvertFrom-Json',
    '$total = $config.packages.Count',
    '$succeeded = 0',
    '$failed = 0',
    '',
    'Write-Host "Starting batch installation of $total package(s)..." -ForegroundColor Green',
    'Write-Host ""',
    '',
    'for ($i = 0; $i -lt $total; $i++) {',
    '    $pkg = $config.packages[$i]',
    '    $num = $i + 1',
    '    Write-Host "[$num/$total] Installing $($pkg.name) ($($pkg.id))..." -ForegroundColor Cyan',
    `    $args = @('install', '--id', $pkg.id${silentFlag}${agreeFlags}${forceFlag}${includeUnknownFlag})`,
    "    if ($pkg.PSObject.Properties.Name -contains 'source' -and $pkg.source -and $pkg.source -ne 'winget') {",
    "        $args += @('--source', $pkg.source)",
    '    }',
    '',
    '    try {',
    '        & winget @args',
    '        if ($LASTEXITCODE -eq 0) {',
    '            Write-Host "  [OK] $($pkg.name) installed successfully." -ForegroundColor Green',
    '            $succeeded++',
    '        } else {',
    '            Write-Host "  [FAIL] $($pkg.name) returned exit code $LASTEXITCODE." -ForegroundColor Red',
    '            $failed++',
    '        }',
    '    } catch {',
    '        Write-Host "  [ERROR] $($_.Exception.Message)" -ForegroundColor Red',
    '        $failed++',
    '    }',
    '    Write-Host ""',
    '}',
    '',
    'Write-Host "============================================================" -ForegroundColor Cyan',
    'Write-Host "Completed: $succeeded succeeded, $failed failed out of $total total." -ForegroundColor Cyan',
    'Write-Host "============================================================" -ForegroundColor Cyan'
  ].join('\n');
}
import { isTauriApp, executeTauriStream, killConflictingProcessTauri } from './tauriBridge';

/**
 * Terminate a conflicting Windows process (e.g. EpicGamesLauncher.exe or ffmpeg.exe)
 */
export async function terminateProcess(processName: string): Promise<boolean> {
  if (isTauriApp()) {
    return killConflictingProcessTauri(processName);
  }
  try {
    const res = await fetch('/api/system/kill-process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ processName }),
    });
    const data = await res.json();
    return Boolean(data.success);
  } catch {
    return false;
  }
}

/**
 * Execute real winget command on live system (Tauri desktop native or Express SSE stream)
 */
export async function executeLiveWingetStream(
  type: 'install' | 'upgrade' | 'uninstall',
  pkg: { id: string; name: string; source?: string },
  options: InstallOptions,
  onLog: (line: string, level: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR', details?: string[]) => void,
  abortSignal?: AbortSignal
): Promise<{ success: boolean; exitCode: number; errorDetails?: string[] }> {
  // If running inside Tauri native desktop application, invoke Rust command directly
  if (isTauriApp()) {
    return executeTauriStream(type, pkg, options, (line, level) => onLog(line, level), abortSignal);
  }

  // Otherwise, use live Express backend with Server-Sent Events (SSE)
  return new Promise((resolve) => {
    const endpoint =
      type === 'install'
        ? '/api/winget/stream/install'
        : type === 'upgrade'
        ? '/api/winget/stream/upgrade'
        : '/api/winget/stream/uninstall';
    const url = new URL(endpoint, window.location.origin);
    url.searchParams.set('id', pkg.id);
    if (pkg.source) url.searchParams.set('source', pkg.source);
    url.searchParams.set('silent', options.silent ? 'true' : 'false');
    url.searchParams.set('acceptAgreements', options.acceptAgreements ? 'true' : 'false');
    url.searchParams.set('force', options.force ? 'true' : 'false');
    url.searchParams.set('includeUnknown', options.includeUnknown ? 'true' : 'false');
    url.searchParams.set(
      'closeConflicting',
      options.closeConflictingProcesses ? 'true' : 'false'
    );
    if (options.overrideArgs) {
      url.searchParams.set('overrideArgs', options.overrideArgs);
    }

    const eventSource = new EventSource(url.toString());

    if (abortSignal) {
      abortSignal.addEventListener('abort', () => {
        eventSource.close();
        fetch('/api/winget/cancel', { method: 'POST' }).catch(() => {});
        resolve({ success: false, exitCode: 130 });
      });
    }

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'log') {
          onLog(data.line, data.level || 'INFO', data.details);
        } else if (data.type === 'exit') {
          eventSource.close();
          resolve({
            success: data.success ?? (data.code === 0),
            exitCode: data.code ?? 0,
            errorDetails: data.details,
          });
        }
      } catch {
        onLog(event.data, 'INFO');
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
      onLog(`Stream connection closed for ${pkg.name}.`, 'WARNING');
      resolve({ success: false, exitCode: 1 });
    };
  });
}

/**
 * Scan currently installed applications using winget list
 */
export async function scanInstalledPackages(): Promise<{
  wingetAvailable: boolean;
  packages: Array<{ name: string; id: string; version: string; available?: string; source: string }>;
  error?: string;
}> {
  if (isTauriApp()) {
    const { scanTauriInstalled } = await import('./tauriBridge');
    return scanTauriInstalled();
  }

  const res = await fetch('/api/winget/installed');
  return res.json();
}

/**
 * Search available packages live using winget search (Tauri desktop native or Express REST API)
 */
export async function searchWingetPackages(
  query: string,
  count?: number
): Promise<{
  wingetAvailable: boolean;
  results: WingetSearchResult[];
  error?: string;
}> {
  if (isTauriApp()) {
    const { searchTauriPackages } = await import('./tauriBridge');
    return searchTauriPackages(query, count);
  }

  try {
    const url = new URL('/api/winget/search', window.location.origin);
    url.searchParams.set('q', query);
    if (count) url.searchParams.set('count', String(count));

    const res = await fetch(url.toString());
    const data = await res.json();
    return {
      wingetAvailable: data.wingetAvailable ?? true,
      results: data.results || [],
      error: data.error,
    };
  } catch (err: any) {
    return {
      wingetAvailable: false,
      results: [],
      error: err?.message || String(err),
    };
  }
}

/**
 * List currently pinned package IDs via `winget pin list`
 */
export async function listWingetPins(): Promise<string[]> {
  if (isTauriApp()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<string[]>('list_winget_pins');
    } catch {
      return [];
    }
  }
  try {
    const res = await fetch('/api/winget/pins');
    const data = await res.json();
    return Array.isArray(data.pinnedIds) ? data.pinnedIds : [];
  } catch {
    return [];
  }
}

/**
 * Pin a package to exclude it from bulk upgrades
 */
export async function pinWingetPackage(id: string): Promise<{ success: boolean; message?: string }> {
  if (isTauriApp()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<{ success: boolean; message?: string }>('pin_winget_package', { packageId: id });
    } catch (err: any) {
      return { success: false, message: err?.message || String(err) };
    }
  }
  try {
    const res = await fetch('/api/winget/pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err?.message || String(err) };
  }
}

/**
 * Generate a WinGet Configuration (.winget DSC) YAML file for selected packages
 */
export function generateWingetDscYaml(
  packages: Array<{ id: string; name: string; source?: string }>
): string {
  const lines = [
    '# yaml-language-server: $schema=https://aka.ms/configuration-dsc-schema/0.2',
    '# Generated by Winget Package Manager',
    `# Date: ${new Date().toISOString()}`,
    'properties:',
    '  configurationVersion: 0.2.0',
    '  resources:',
  ];

  for (const pkg of packages) {
    lines.push(
      `    - resource: Microsoft.WinGet.DSC/WinGetPackage`,
      `      id: ${pkg.id.replace(/[^a-zA-Z0-9_.-]/g, '_')}`,
      `      directives:`,
      `        description: Install ${pkg.name}`,
      `        allowPrerelease: false`,
      `      settings:`,
      `        id: ${pkg.id}`,
      `        source: ${pkg.source || 'winget'}`,
      `        ensure: Present`
    );
  }

  return lines.join('\n');
}

/**
 * Unpin a previously pinned package
 */
export async function unpinWingetPackage(id: string): Promise<{ success: boolean; message?: string }> {
  if (isTauriApp()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<{ success: boolean; message?: string }>('unpin_winget_package', { packageId: id });
    } catch (err: any) {
      return { success: false, message: err?.message || String(err) };
    }
  }
  try {
    const res = await fetch('/api/winget/unpin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err?.message || String(err) };
  }
}

