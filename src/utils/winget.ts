import { PackageItem, UpdatePackageItem, InstallOptions } from '../types';

export function getWingetInstallCommand(pkg: PackageItem, options: InstallOptions): string {
  const parts: string[] = ['winget', 'install', '--id', `"${pkg.id}"`];
  if (options.silent) {
    parts.push('--silent');
  }
  if (options.acceptAgreements) {
    parts.push('--accept-package-agreements', '--accept-source-agreements');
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
  if (pkg.source && pkg.source !== 'winget') {
    parts.push('--source', pkg.source);
  }
  return parts.join(' ');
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
    `    $args = @('install', '--id', $pkg.id${silentFlag}${agreeFlags})`,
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

/**
 * Execute real winget command on live system via Server-Sent Events stream
 */
export async function executeLiveWingetStream(
  type: 'install' | 'upgrade',
  pkg: { id: string; name: string; source?: string },
  options: InstallOptions,
  onLog: (line: string, level: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR') => void,
  abortSignal?: AbortSignal
): Promise<{ success: boolean; exitCode: number }> {
  return new Promise((resolve, reject) => {
    const url = new URL(
      type === 'install' ? '/api/winget/stream/install' : '/api/winget/stream/upgrade',
      window.location.origin
    );
    url.searchParams.set('id', pkg.id);
    if (pkg.source) url.searchParams.set('source', pkg.source);
    url.searchParams.set('silent', options.silent ? 'true' : 'false');
    url.searchParams.set('acceptAgreements', options.acceptAgreements ? 'true' : 'false');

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
          onLog(data.line, data.level || 'INFO');
        } else if (data.type === 'exit') {
          eventSource.close();
          resolve({ success: data.success ?? (data.code === 0), exitCode: data.code ?? 0 });
        }
      } catch (err) {
        onLog(event.data, 'INFO');
      }
    };

    eventSource.onerror = (err) => {
      eventSource.close();
      onLog(`Connection closed or server error while running ${pkg.name}.`, 'WARNING');
      resolve({ success: false, exitCode: 1 });
    };
  });
}
