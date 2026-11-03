<#
.SYNOPSIS
    Batch installs packages on Windows using the Windows Package Manager (winget).

.DESCRIPTION
    Automates the installation of packages defined in a JSON configuration file or
    embedded fallback catalog. Supports silent unattended operation, dry-run simulation,
    interactive selection, custom configurations, and detailed logging.

.PARAMETER ConfigFile
    Path to a custom JSON configuration file containing package definitions.
    Defaults to 'packages.json' in the script directory if present, or embedded fallback.

.PARAMETER DryRun
    Simulates the installation process without executing 'winget install'.
    Supports PowerShell's standard -WhatIf switch as well.

.PARAMETER LogPath
    Path to a file where timestamped log entries should be recorded.

.PARAMETER Interactive
    Prompts the user to interactively choose packages to install from the loaded catalog.

.PARAMETER SkipAgreementPrompts
    Whether to pass --accept-package-agreements and --accept-source-agreements to winget.
    Defaults to $true for non-interactive batch installs. Set to $false to prompt for agreements.

.PARAMETER PromptForAgreements
    Alias/convenience switch to prompt for agreements interactively instead of auto-accepting.

.EXAMPLE
    .\Winget-Install-Packages.ps1
    Installs all default packages unattended.

.EXAMPLE
    .\Winget-Install-Packages.ps1 -DryRun
    Simulates the installation without making any system changes.

.EXAMPLE
    .\Winget-Install-Packages.ps1 -Interactive -LogPath .\install.log
    Interactively choose packages and log output to install.log.

.EXAMPLE
    .\Winget-Install-Packages.ps1 -ConfigFile .\my-tools.json -DryRun
    Simulates installation of packages from a custom JSON file.
#>
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Position = 0)]
    [string]$ConfigFile,

    [switch]$DryRun,

    [string]$LogPath,

    [switch]$Interactive,

    [switch]$SkipAgreementPrompts = $true,

    [Alias('PromptAgreements')]
    [switch]$PromptForAgreements
)

# Embedded package configuration fallback
$configJson = @'
{
  "packages": [
    {
      "id": "7zip.7zip",
      "name": "7-Zip"
    },
    { 
      "id": "Anthropic.Claude",
      "name": "Claude"
    },
    {
      "id": "Blizzard.BattleNet",
      "name": "Battle.net"
    },
    {
      "id": "9PLM9XGG6VKS",
      "name": "ChatGPT",
      "source": "msstore"
    },
    {
      "id": "CrystalDewWorld.CrystalDiskInfo",
      "name": "CrystalDiskInfo"
    },
    {
      "id": "ElectronicArts.EADesktop",
      "name": "EA app"
    },
    {
      "id": "EpicGames.EpicGamesLauncher",
      "name": "Epic Games Launcher"
    },
    {
      "id": "Foxit.FoxitReader",
      "name": "Foxit Reader"
    },
    {
      "id": "voidtools.Everything",
      "name": "Everything"
    },
    {
      "id": "Fastfetch-cli.Fastfetch",
      "name": "FastFetch"
    },
    {
      "id": "Mozilla.Firefox",
      "name": "Firefox"
    },
    {
      "id": "Git.Git",
      "name": "Git"
    },
    {
      "id": "GitHub.GitHubDesktop",
      "name": "GitHub Desktop"
    },
    {
      "id": "Axosoft.GitKraken",
      "name": "GitKraken"
    },
    {
      "id": "GOG.Galaxy",
      "name": "GOG Galaxy"
    },
    {
      "id": "Google.Chrome",
      "name": "Google Chrome"
    },
    {
      "id": "Google.AntigravityIDE",
      "name": "AntigravityIDE"
    },
    {
      "id": "HandBrake.HandBrake",
      "name": "HandBrake"
    },
    {
      "id": "HandBrake.HandBrakeCLI",
      "name": "HandBrakeCLI"
    },
    {
      "id": "REALiX.HWiNFO",
      "name": "HWiNFO"
    },
    {
      "id": "ElementLabs.LMStudio",
      "name": "LM Studio"
    },
    {
      "id": "MediaArea.MediaInfo.GUI",
      "name": "MediaInfo"
    },
    {
      "id": "MoritzBunkus.MKVToolNix",
      "name": "MKVToolNix"
    },
    {
      "id": "clsid2.mpc-hc",
      "name": "MPC-HC"
    },
    {
      "id": "Notepad++.Notepad++",
      "name": "Notepad++"
    },
    {
      "id": "Nlitesoft.NTLite",
      "name": "NTLite"
    },
    {
      "id": "Ollama.Ollama",
      "name": "Ollama"
    },
    {
      "id": "Microsoft.PowerShell",
      "name": "PowerShell"
    },
    {
      "id": "Microsoft.PowerToys",
      "name": "PowerToys"
    },
    {
      "id": "qBittorrent.qBittorrent",
      "name": "qBittorrent"
    },
    {
      "id": "Valve.Steam",
      "name": "Steam"
    },
    {
      "id": "Nikse.SubtitleEdit",
      "name": "SubtitleEdit"
    },
    {
      "id": "Ubisoft.Connect",
      "name": "Ubisoft Connect"
    },
    {
      "id": "UnslothAI.Unsloth",
      "name": "Unsloth"
    },
    {
      "id": "Microsoft.VisualStudioCode",
      "name": "VSCode"
    },
    {
      "id": "WinSCP.WinSCP",
      "name": "WinSCP"
    },
    {
      "id": "9NBLGGH30XJ3",
      "name": "Xbox Accessories",
      "source": "msstore"
    }
  ]
}
'@

# Resolve log file directory if LogPath specified
if ($LogPath) {
    try {
        $logDir = Split-Path -Path $LogPath -Parent
        if ($logDir -and -not (Test-Path -Path $logDir)) {
            New-Item -ItemType Directory -Path $logDir -Force | Out-Null
        }
    } catch {
        Write-Warning "Could not prepare directory for log file '$LogPath': $_"
    }
}

# Logging helper function
function Write-Log {
    param(
        [Parameter(Mandatory = $true)]
        [AllowEmptyString()]
        [AllowNull()]
        [string]$Message,

        [ValidateSet('INFO', 'SUCCESS', 'WARNING', 'ERROR', 'DRYRUN')]
        [string]$Level = 'INFO',

        [System.ConsoleColor]$ForegroundColor
    )

    $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    $logLine = if ([string]::IsNullOrEmpty($Message)) { "" } else { "[$timestamp] [$Level] $Message" }

    if (-not $ForegroundColor) {
        $ForegroundColor = switch ($Level) {
            'INFO'    { [System.ConsoleColor]::White }
            'SUCCESS' { [System.ConsoleColor]::Green }
            'WARNING' { [System.ConsoleColor]::Yellow }
            'ERROR'   { [System.ConsoleColor]::Red }
            'DRYRUN'  { [System.ConsoleColor]::Cyan }
            Default   { [System.ConsoleColor]::Gray }
        }
    }

    Write-Host $Message -ForegroundColor $ForegroundColor

    if ($LogPath) {
        try {
            Add-Content -Path $LogPath -Value $logLine -Encoding utf8
        } catch {
            Write-Warning "Failed to write to log file '$LogPath': $_"
        }
    }
}

# 1. Environment & Dependency Pre-Checks
$wingetCmd = Get-Command -Name 'winget' -ErrorAction SilentlyContinue
if (-not $wingetCmd) {
    Write-Log "Windows Package Manager (winget) was not found in PATH." -Level ERROR
    Write-Log "" -Level INFO
    Write-Log "Remediation Steps:" -Level INFO
    Write-Log "  1. Install 'App Installer' from Microsoft Store: ms-windows-store://pdp/?productid=9NBLGGH4NNS1" -Level INFO
    Write-Log "  2. Or download the latest MSIX bundle from GitHub: https://github.com/microsoft/winget-cli/releases" -Level INFO
    Write-Log "  3. Ensure that the winget install folder is added to your PATH environment variable." -Level INFO
    exit 1
}

# Evaluate simulation & agreement options
$isDryRun = $DryRun.IsPresent -or ($PSBoundParameters.ContainsKey('WhatIf') -and [bool]$PSBoundParameters['WhatIf']) -or [bool]$WhatIfPreference
$skipAgreements = $SkipAgreementPrompts -and (-not $PromptForAgreements.IsPresent)

# 2. External Configuration Loading with Fallback
$packageConfig = $null
$configSource = ''
$scriptRoot = if ($PSScriptRoot) { $PSScriptRoot } else { $PWD.Path }

if ($ConfigFile) {
    if (-not (Test-Path -Path $ConfigFile -PathType Leaf)) {
        Write-Log "Specified configuration file not found: '$ConfigFile'" -Level ERROR
        exit 1
    }
    Write-Log "Loading package configuration from specified file: '$ConfigFile'..." -Level INFO
    try {
        $configContent = Get-Content -Path $ConfigFile -Raw -Encoding utf8
        $packageConfig = $configContent | ConvertFrom-Json
        $configSource = "Custom file ($ConfigFile)"
    } catch {
        Write-Log "Failed to parse JSON in '$ConfigFile': $_" -Level ERROR
        exit 1
    }
} else {
    $localJsonPath = Join-Path -Path $scriptRoot -ChildPath 'packages.json'
    if (Test-Path -Path $localJsonPath -PathType Leaf) {
        Write-Log "Loading package configuration from local file: '$localJsonPath'..." -Level INFO
        try {
            $configContent = Get-Content -Path $localJsonPath -Raw -Encoding utf8
            $packageConfig = $configContent | ConvertFrom-Json
            $configSource = "Local packages.json ($localJsonPath)"
        } catch {
            Write-Log "Failed to parse local '$localJsonPath': $_. Falling back to embedded configuration..." -Level WARNING
            $packageConfig = $configJson | ConvertFrom-Json
            $configSource = 'Embedded fallback configuration (due to parse error)'
        }
    } else {
        Write-Log "packages.json not found in script directory. Falling back to embedded configuration..." -Level WARNING
        $packageConfig = $configJson | ConvertFrom-Json
        $configSource = 'Embedded fallback configuration'
    }
}

if (-not $packageConfig -or -not $packageConfig.packages -or $packageConfig.packages.Count -eq 0) {
    Write-Log "No packages found in configuration ($configSource)." -Level ERROR
    exit 1
}

# 3. Interactive Selection (if requested)
$selectedPackages = $packageConfig.packages

if ($Interactive) {
    Write-Host "`n=== Interactive Package Selection ===" -ForegroundColor Cyan
    Write-Host "Source: $configSource" -ForegroundColor Gray
    Write-Host "Select packages to install by entering numbers (e.g. '1,3,5', '1-10', 'all', or 'none' to cancel):`n" -ForegroundColor Gray

    for ($i = 0; $i -lt $packageConfig.packages.Count; $i++) {
        $pkg = $packageConfig.packages[$i]
        $sourceTag = if ($pkg.PSObject.Properties.Name -contains 'source' -and $pkg.source) { " [source: $($pkg.source)]" } else { "" }
        Write-Host ("  [{0,2}] {1,-28} ({2}){3}" -f ($i + 1), $pkg.name, $pkg.id, $sourceTag)
    }

    Write-Host ""
    $selectionInput = Read-Host -Prompt "Enter selection [Default: all]"
    if ([string]::IsNullOrWhiteSpace($selectionInput)) {
        $selectionInput = 'all'
    }

    if ($selectionInput.Trim().ToLower() -eq 'none') {
        Write-Log "Installation cancelled by user." -Level WARNING
        exit 0
    }

    if ($selectionInput.Trim().ToLower() -eq 'all') {
        $selectedPackages = $packageConfig.packages
    } else {
        $chosenIndices = [System.Collections.Generic.HashSet[int]]::new()
        $tokens = $selectionInput.Split(',', [System.StringSplitOptions]::RemoveEmptyEntries)
        foreach ($t in $tokens) {
            $t = $t.Trim()
            if ($t -match '^(\d+)-(\d+)$') {
                $start = [int]$Matches[1]
                $end = [int]$Matches[2]
                if ($start -gt $end) { $tmp = $start; $start = $end; $end = $tmp }
                for ($k = $start; $k -le $end; $k++) {
                    if ($k -ge 1 -and $k -le $packageConfig.packages.Count) {
                        [void]$chosenIndices.Add($k - 1)
                    }
                }
            } elseif ($t -match '^\d+$') {
                $val = [int]$t
                if ($val -ge 1 -and $val -le $packageConfig.packages.Count) {
                    [void]$chosenIndices.Add($val - 1)
                }
            }
        }

        if ($chosenIndices.Count -eq 0) {
            Write-Log "No valid packages selected. Exiting." -Level WARNING
            exit 0
        }

        $selectedList = [System.Collections.Generic.List[object]]::new()
        for ($i = 0; $i -lt $packageConfig.packages.Count; $i++) {
            if ($chosenIndices.Contains($i)) {
                $selectedList.Add($packageConfig.packages[$i])
            }
        }
        $selectedPackages = $selectedList.ToArray()
    }

    Write-Log "Selected $($selectedPackages.Count) of $($packageConfig.packages.Count) package(s) for installation." -Level INFO
}

# 4. Installation Execution Loop & Tracking
$totalConfigured = $packageConfig.packages.Count
$totalSelected = $selectedPackages.Count
$skippedCount = $totalConfigured - $totalSelected
$succeededCount = 0
$failedCount = 0
$failureDetails = [System.Collections.Generic.List[PSCustomObject]]::new()

if ($isDryRun) {
    Write-Log "=== SIMULATION / DRY RUN MODE ACTIVATED ===" -Level DRYRUN
    Write-Log "No packages will be installed. Commands will only be previewed." -Level DRYRUN
}

Write-Log "Starting installation of $totalSelected package(s)..." -Level INFO

$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
$currentIndex = 0

foreach ($package in $selectedPackages) {
    $currentIndex++
    Write-Progress -Activity 'Installing winget packages' -Status "$($package.name) ($currentIndex of $totalSelected)" -PercentComplete (($currentIndex - 1) / $totalSelected * 100)

    $wingetArgs = @(
        'install',
        '--id', $package.id,
        '--silent'
    )

    if ($skipAgreements) {
        $wingetArgs += @('--accept-package-agreements', '--accept-source-agreements')
    }

    if ($package.PSObject.Properties.Name -contains 'source' -and $package.source) {
        $wingetArgs += @('--source', $package.source)
    }

    if ($isDryRun) {
        $commandPreview = "winget " + ($wingetArgs -join ' ')
        Write-Log "[$currentIndex/$totalSelected] [SIMULATED] $commandPreview" -Level DRYRUN
        $succeededCount++
    } else {
        Write-Log "[$currentIndex/$totalSelected] Installing $($package.name) ($($package.id))..." -Level INFO
        & winget @wingetArgs

        if ($LASTEXITCODE -eq 0) {
            $succeededCount++
            Write-Log "$($package.name) installed successfully." -Level SUCCESS
        } else {
            $failedCount++
            $failureDetails.Add([PSCustomObject]@{
                Package  = $package.name
                Id       = $package.id
                ExitCode = $LASTEXITCODE
            })
            Write-Log "Failed to install $($package.name). Exit code: $LASTEXITCODE" -Level ERROR
        }
    }
}

Write-Progress -Activity 'Installing winget packages' -Completed
$stopwatch.Stop()

$totalMinutes = [int][System.Math]::Floor($stopwatch.Elapsed.TotalMinutes)
$elapsedTime = "{0:d2}m {1:d2}s {2:d3}ms" -f $totalMinutes, $stopwatch.Elapsed.Seconds, $stopwatch.Elapsed.Milliseconds

# 5. Execution Summary & Metrics
Write-Log "" -Level INFO
Write-Log "============================================================" -Level INFO
Write-Log "                    EXECUTION SUMMARY" -Level INFO
Write-Log "============================================================" -Level INFO
Write-Log ("Total Configured : {0}" -f $totalConfigured) -Level INFO
Write-Log ("Total Selected   : {0}" -f $totalSelected) -Level INFO
Write-Log ("Succeeded        : {0}" -f $succeededCount) -Level $(if ($failedCount -eq 0) { 'SUCCESS' } else { 'INFO' })
Write-Log ("Failed           : {0}" -f $failedCount) -Level $(if ($failedCount -gt 0) { 'ERROR' } else { 'INFO' })
Write-Log ("Skipped          : {0}" -f $skippedCount) -Level INFO
Write-Log ("Elapsed Time     : {0}" -f $elapsedTime) -Level INFO
Write-Log "============================================================" -Level INFO

if ($failureDetails.Count -gt 0) {
    Write-Log "" -Level ERROR
    Write-Log "Failed Packages Summary:" -Level ERROR
    foreach ($item in $failureDetails) {
        Write-Log ("  - {0} ({1}) - Exit Code: {2}" -f $item.Package, $item.Id, $item.ExitCode) -Level ERROR
    }
    exit 1
}

exit 0
