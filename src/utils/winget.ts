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
    '# Winget Batch Installation Script',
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

export function generateSimulationLogs(pkg: { id: string; name: string; source?: string }, op: 'install' | 'upgrade'): string[] {
  const isMsStore = pkg.source === 'msstore';
  if (op === 'upgrade') {
    return [
      `Found ${pkg.name} [${pkg.id}] in ${pkg.source || 'winget'} catalog.`,
      `Querying upgrade manifest for ${pkg.id}...`,
      `Downloading update installer package...`,
      `[████████████████████████████████] 100% Verified installer hash.`,
      `Starting background package upgrade...`,
      `Successfully upgraded ${pkg.name} to the latest version.`
    ];
  }

  if (isMsStore) {
    return [
      `Searching Microsoft Store for product ID [${pkg.id}]...`,
      `Found store package: ${pkg.name}`,
      `Acquiring license from Microsoft Store...`,
      `Installing from msstore repository...`,
      `[████████████████████████████████] 100% Downloaded package payload.`,
      `Successfully installed ${pkg.name} [${pkg.id}].`
    ];
  }

  return [
    `Found ${pkg.name} [${pkg.id}] Version latest`,
    `Verifying package publisher and SHA-256 signature...`,
    `Downloading installer payload: https://dl.delivery.mp.microsoft.com/...`,
    `[████████████████████████████████] 100% Checksum validation successful.`,
    `Executing unattended silent installation flags...`,
    `Successfully installed ${pkg.name}!`
  ];
}
