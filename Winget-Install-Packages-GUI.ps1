# Embedded package configuration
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

$ErrorActionPreference = 'Stop'
$config = $configJson | ConvertFrom-Json

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms

[System.Windows.Forms.Application]::EnableVisualStyles()

$form = [System.Windows.Forms.Form]::new()
$form.Text = 'Winget Package Manager v1.1.0'
$form.StartPosition = 'CenterScreen'
$form.ClientSize = [System.Drawing.Size]::new(1020, 740)
$form.FormBorderStyle = 'FixedSingle'
$form.MaximizeBox = $false
$form.Font = [System.Drawing.Font]::new('Segoe UI', 9)

$scriptRoot = if ($PSScriptRoot) { $PSScriptRoot } else { $PWD.Path }
foreach ($relIcon in @('src-tauri\icons\icon.ico', 'public\favicon.ico')) {
    $candidateIcon = Join-Path -Path $scriptRoot -ChildPath $relIcon
    if (Test-Path -LiteralPath $candidateIcon) {
        try {
            $form.Icon = [System.Drawing.Icon]::new($candidateIcon)
            break
        } catch {}
    }
}

$headerLabel = [System.Windows.Forms.Label]::new()
$headerLabel.Text = 'Winget Package Manager v1.1.0'
$headerLabel.Font = [System.Drawing.Font]::new('Segoe UI Semibold', 16)
$headerLabel.AutoSize = $true
$headerLabel.Location = [System.Drawing.Point]::new(16, 14)

$subLabel = [System.Windows.Forms.Label]::new()
$subLabel.Text = 'Install selected apps or scan this PC for available updates.'
$subLabel.AutoSize = $true
$subLabel.Location = [System.Drawing.Point]::new(19, 50)

$tabControl = [System.Windows.Forms.TabControl]::new()
$tabControl.Location = [System.Drawing.Point]::new(20, 82)
$tabControl.Size = [System.Drawing.Size]::new(630, 465)
$tabControl.Anchor = 'Top, Bottom, Left'

$installTab = [System.Windows.Forms.TabPage]::new()
$installTab.Text = 'Install'

$updatesTab = [System.Windows.Forms.TabPage]::new()
$updatesTab.Text = 'Updates'

$tabControl.TabPages.AddRange(@($installTab, $updatesTab))

$installList = [System.Windows.Forms.ListView]::new()
$installList.CheckBoxes = $true
$installList.FullRowSelect = $true
$installList.GridLines = $true
$installList.HideSelection = $false
$installList.Dock = 'Fill'
$installList.View = [System.Windows.Forms.View]::Details
[void]$installList.Columns.Add('Package', 180)
[void]$installList.Columns.Add('Id', 225)
[void]$installList.Columns.Add('Source', 75)
[void]$installList.Columns.Add('Status', 105)

foreach ($package in $config.packages) {
    $source = if ($package.PSObject.Properties.Name -contains 'source') { $package.source } else { 'winget' }
    $item = [System.Windows.Forms.ListViewItem]::new($package.name)
    $item.Checked = $true
    $item.Tag = [pscustomobject]@{
        Name      = $package.name
        Id        = $package.id
        Source    = $source
        Operation = 'install'
    }
    [void]$item.SubItems.Add($package.id)
    [void]$item.SubItems.Add($source)
    [void]$item.SubItems.Add('Ready')
    [void]$installList.Items.Add($item)
}

$updatesPanel = [System.Windows.Forms.Panel]::new()
$updatesPanel.Dock = 'Fill'

$updatesInfoLabel = [System.Windows.Forms.Label]::new()
$updatesInfoLabel.Text = 'Click Scan Updates to ask winget what installed apps have updates available.'
$updatesInfoLabel.AutoSize = $false
$updatesInfoLabel.Location = [System.Drawing.Point]::new(8, 8)
$updatesInfoLabel.Size = [System.Drawing.Size]::new(596, 22)
$updatesInfoLabel.Anchor = 'Top, Left, Right'

$updatesList = [System.Windows.Forms.ListView]::new()
$updatesList.CheckBoxes = $true
$updatesList.FullRowSelect = $true
$updatesList.GridLines = $true
$updatesList.HideSelection = $false
$updatesList.Location = [System.Drawing.Point]::new(8, 36)
$updatesList.Size = [System.Drawing.Size]::new(596, 390)
$updatesList.Anchor = 'Top, Bottom, Left, Right'
$updatesList.View = [System.Windows.Forms.View]::Details
[void]$updatesList.Columns.Add('Package', 150)
[void]$updatesList.Columns.Add('Id', 190)
[void]$updatesList.Columns.Add('Installed', 80)
[void]$updatesList.Columns.Add('Available', 80)
[void]$updatesList.Columns.Add('Source', 70)
[void]$updatesList.Columns.Add('Status', 90)

$updatesPanel.Controls.AddRange(@($updatesInfoLabel, $updatesList))
$installTab.Controls.Add($installList)
$updatesTab.Controls.Add($updatesPanel)

$logBox = [System.Windows.Forms.TextBox]::new()
$logBox.Location = [System.Drawing.Point]::new(670, 106)
$logBox.Size = [System.Drawing.Size]::new(334, 441)
$logBox.Anchor = 'Top, Bottom, Left, Right'
$logBox.Multiline = $true
$logBox.ReadOnly = $true
$logBox.ScrollBars = 'Vertical'
$logBox.WordWrap = $false

$logLabel = [System.Windows.Forms.Label]::new()
$logLabel.Text = 'Log'
$logLabel.AutoSize = $false
$logLabel.Location = [System.Drawing.Point]::new(670, 84)
$logLabel.Size = [System.Drawing.Size]::new(334, 18)
$logLabel.Anchor = 'Top, Left, Right'

$overallProgressLabel = [System.Windows.Forms.Label]::new()
$overallProgressLabel.Text = 'Overall progress: 0 of 0 (0%)'
$overallProgressLabel.AutoSize = $false
$overallProgressLabel.Location = [System.Drawing.Point]::new(20, 562)
$overallProgressLabel.Size = [System.Drawing.Size]::new(984, 18)
$overallProgressLabel.Anchor = 'Bottom, Left, Right'

$overallProgressBar = [System.Windows.Forms.ProgressBar]::new()
$overallProgressBar.Location = [System.Drawing.Point]::new(20, 582)
$overallProgressBar.Size = [System.Drawing.Size]::new(984, 22)
$overallProgressBar.Anchor = 'Bottom, Left, Right'
$overallProgressBar.Minimum = 0
$overallProgressBar.Maximum = 100

$currentProgressLabel = [System.Windows.Forms.Label]::new()
$currentProgressLabel.Text = 'Current task: idle'
$currentProgressLabel.AutoSize = $false
$currentProgressLabel.Location = [System.Drawing.Point]::new(20, 612)
$currentProgressLabel.Size = [System.Drawing.Size]::new(984, 18)
$currentProgressLabel.Anchor = 'Bottom, Left, Right'

$currentProgressBar = [System.Windows.Forms.ProgressBar]::new()
$currentProgressBar.Location = [System.Drawing.Point]::new(20, 632)
$currentProgressBar.Size = [System.Drawing.Size]::new(984, 22)
$currentProgressBar.Anchor = 'Bottom, Left, Right'
$currentProgressBar.Minimum = 0
$currentProgressBar.Maximum = 100
$currentProgressBar.Style = 'Blocks'

$statusLabel = [System.Windows.Forms.Label]::new()
$statusLabel.Text = 'Ready.'
$statusLabel.AutoSize = $false
$statusLabel.Location = [System.Drawing.Point]::new(20, 662)
$statusLabel.Size = [System.Drawing.Size]::new(984, 22)
$statusLabel.Anchor = 'Bottom, Left, Right'

$startInstallButton = [System.Windows.Forms.Button]::new()
$startInstallButton.Text = 'Start Install'
$startInstallButton.Location = [System.Drawing.Point]::new(20, 692)
$startInstallButton.Size = [System.Drawing.Size]::new(115, 30)
$startInstallButton.Anchor = 'Bottom, Left'

$scanUpdatesButton = [System.Windows.Forms.Button]::new()
$scanUpdatesButton.Text = 'Scan Updates'
$scanUpdatesButton.Location = [System.Drawing.Point]::new(145, 692)
$scanUpdatesButton.Size = [System.Drawing.Size]::new(115, 30)
$scanUpdatesButton.Anchor = 'Bottom, Left'

$startUpdatesButton = [System.Windows.Forms.Button]::new()
$startUpdatesButton.Text = 'Start Update'
$startUpdatesButton.Location = [System.Drawing.Point]::new(270, 692)
$startUpdatesButton.Size = [System.Drawing.Size]::new(115, 30)
$startUpdatesButton.Anchor = 'Bottom, Left'

$selectAllButton = [System.Windows.Forms.Button]::new()
$selectAllButton.Text = 'Select All'
$selectAllButton.Location = [System.Drawing.Point]::new(395, 692)
$selectAllButton.Size = [System.Drawing.Size]::new(95, 30)
$selectAllButton.Anchor = 'Bottom, Left'

$clearButton = [System.Windows.Forms.Button]::new()
$clearButton.Text = 'Clear'
$clearButton.Location = [System.Drawing.Point]::new(500, 692)
$clearButton.Size = [System.Drawing.Size]::new(95, 30)
$clearButton.Anchor = 'Bottom, Left'

$closeButton = [System.Windows.Forms.Button]::new()
$closeButton.Text = 'Close'
$closeButton.Location = [System.Drawing.Point]::new(909, 692)
$closeButton.Size = [System.Drawing.Size]::new(95, 30)
$closeButton.Anchor = 'Bottom, Right'

$form.Controls.AddRange(@(
        $headerLabel,
        $subLabel,
        $tabControl,
        $logLabel,
        $logBox,
        $overallProgressLabel,
        $overallProgressBar,
        $currentProgressLabel,
        $currentProgressBar,
        $statusLabel,
        $startInstallButton,
        $scanUpdatesButton,
        $startUpdatesButton,
        $selectAllButton,
        $clearButton,
        $closeButton
    ))

$operationQueue = @()
$currentEntry = $null
$currentProcess = $null
$currentLogPath = $null
$completedOperations = 0
$failedOperations = 0
$isBusy = $false
$scanProcess = $null
$scanLogPath = $null

$operationTimer = [System.Windows.Forms.Timer]::new()
$operationTimer.Interval = 1000

$scanTimer = [System.Windows.Forms.Timer]::new()
$scanTimer.Interval = 1000

function Add-LogLine {
    param([string]$Message)

    $timestamp = Get-Date -Format 'HH:mm:ss'
    $logBox.AppendText("[$timestamp] $Message$([Environment]::NewLine)")
}

function ConvertTo-CommandLineArgument {
    param([string]$Argument)

    if ($Argument -notmatch '[\s"]') {
        return $Argument
    }

    return '"' + ($Argument -replace '"', '\"') + '"'
}

function Set-ControlsEnabled {
    param([bool]$Enabled)

    $script:isBusy = -not $Enabled
    $startInstallButton.Enabled = $Enabled
    $scanUpdatesButton.Enabled = $Enabled
    $startUpdatesButton.Enabled = $Enabled
    $selectAllButton.Enabled = $Enabled
    $clearButton.Enabled = $Enabled
    $installList.Enabled = $Enabled
    $updatesList.Enabled = $Enabled
}

function Get-ActiveList {
    if ($tabControl.SelectedTab -eq $updatesTab) {
        return $updatesList
    }

    return $installList
}

function Update-OverallProgress {
    $total = $operationQueue.Count

    if ($total -eq 0) {
        $overallProgressBar.Value = 0
        $overallProgressLabel.Text = 'Overall progress: 0 of 0 (0%)'
        return
    }

    $percent = [Math]::Min(100, [int](($completedOperations / $total) * 100))
    $overallProgressBar.Value = $percent
    $overallProgressLabel.Text = "Overall progress: $completedOperations of $total ($percent%)"
}

function Reset-CurrentProgress {
    param([string]$Text)

    $currentProgressBar.Style = 'Blocks'
    $currentProgressBar.MarqueeAnimationSpeed = 0
    $currentProgressBar.Value = 0
    $currentProgressLabel.Text = $Text
}

function Start-CommandProcess {
    param(
        [string]$CommandLine,
        [string]$LogPrefix
    )

    $logPath = [System.IO.Path]::Combine(
        [System.IO.Path]::GetTempPath(),
        "$LogPrefix-$([guid]::NewGuid()).log"
    )

    $processStartInfo = [System.Diagnostics.ProcessStartInfo]::new()
    $processStartInfo.FileName = $env:ComSpec
    $processStartInfo.Arguments = "/d /c $CommandLine > $(ConvertTo-CommandLineArgument $logPath) 2>&1"
    $processStartInfo.CreateNoWindow = $true
    $processStartInfo.UseShellExecute = $false

    return [pscustomobject]@{
        Process = [System.Diagnostics.Process]::Start($processStartInfo)
        LogPath = $logPath
    }
}

function Get-WingetArguments {
    param($Entry)

    $package = $Entry.Package
    $arguments = @(
        $Entry.Operation,
        '--id', $package.Id,
        '--silent',
        '--accept-package-agreements',
        '--accept-source-agreements'
    )

    if ($package.Source -and $package.Source -ne 'winget') {
        $arguments += @('--source', $package.Source)
    }

    return $arguments
}

function Complete-OperationRun {
    Set-ControlsEnabled $true
    $currentProgressBar.Style = 'Blocks'
    $currentProgressBar.MarqueeAnimationSpeed = 0
    $currentProgressBar.Value = 100
    $currentProgressLabel.Text = 'Current task: done'
    $overallProgressBar.Value = 100
    $overallProgressLabel.Text = "Overall progress: $completedOperations of $($operationQueue.Count) (100%)"

    if ($failedOperations -eq 0) {
        $statusLabel.Text = 'Done.'
        Add-LogLine 'All selected tasks finished.'
        [System.Windows.Forms.MessageBox]::Show(
            'All selected tasks finished.',
            'Winget Package Installer',
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Information
        ) | Out-Null
    }
    else {
        $statusLabel.Text = "Done with $failedOperations failure(s)."
        Add-LogLine "All selected tasks finished with $failedOperations failure(s)."
        [System.Windows.Forms.MessageBox]::Show(
            "All selected tasks finished with $failedOperations failure(s).",
            'Winget Package Installer',
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Warning
        ) | Out-Null
    }
}

function Start-NextOperation {
    if ($completedOperations -ge $operationQueue.Count) {
        $operationTimer.Stop()
        Complete-OperationRun
        return
    }

    $script:currentEntry = $operationQueue[$completedOperations]
    $package = $currentEntry.Package
    $currentNumber = $completedOperations + 1
    $total = $operationQueue.Count
    $actionText = if ($currentEntry.Operation -eq 'upgrade') { 'Updating' } else { 'Installing' }

    $currentEntry.List.Items[$currentEntry.Index].SubItems[$currentEntry.StatusColumn].Text = $actionText
    $currentProgressBar.Style = 'Marquee'
    $currentProgressBar.MarqueeAnimationSpeed = 30
    $currentProgressLabel.Text = "Current task: $currentNumber of $total - $($package.Name)"
    $statusLabel.Text = "$actionText $currentNumber of ${total}: $($package.Name)..."
    Update-OverallProgress
    Add-LogLine "$actionText $currentNumber of ${total}: $($package.Name)..."

    $wingetArgs = Get-WingetArguments $currentEntry
    $commandLine = 'winget ' + (($wingetArgs | ForEach-Object { ConvertTo-CommandLineArgument $_ }) -join ' ')

    try {
        $started = Start-CommandProcess -CommandLine $commandLine -LogPrefix 'WingetPackageInstaller'
        $script:currentProcess = $started.Process
        $script:currentLogPath = $started.LogPath
        $operationTimer.Start()
    }
    catch {
        $script:failedOperations++
        $script:completedOperations++
        $currentEntry.List.Items[$currentEntry.Index].SubItems[$currentEntry.StatusColumn].Text = 'Failed'
        Add-LogLine "Failed to start $($package.Name): $($_.Exception.Message)"
        Reset-CurrentProgress 'Current task: failed to start'
        Update-OverallProgress
        Start-NextOperation
    }
}

function Finish-CurrentOperation {
    $operationTimer.Stop()

    $package = $currentEntry.Package
    $actionDone = if ($currentEntry.Operation -eq 'upgrade') { 'updated' } else { 'installed' }
    $currentProcess.WaitForExit()
    $exitCode = $currentProcess.ExitCode
    $output = if (Test-Path -LiteralPath $currentLogPath) {
        Get-Content -LiteralPath $currentLogPath -ErrorAction SilentlyContinue
    }
    else {
        @()
    }

    if ($exitCode -eq 0) {
        $currentEntry.List.Items[$currentEntry.Index].SubItems[$currentEntry.StatusColumn].Text = 'Done'
        $statusLabel.Text = "$($package.Name) $actionDone successfully."
        Add-LogLine "$($package.Name) $actionDone successfully."
    }
    else {
        $script:failedOperations++
        $currentEntry.List.Items[$currentEntry.Index].SubItems[$currentEntry.StatusColumn].Text = 'Failed'
        $statusLabel.Text = "Failed to $($currentEntry.Operation) $($package.Name). Exit code: $exitCode"
        Add-LogLine "Failed to $($currentEntry.Operation) $($package.Name). Exit code: $exitCode"
    }

    foreach ($line in $output) {
        if (-not [string]::IsNullOrWhiteSpace($line)) {
            Add-LogLine "  $line"
        }
    }

    Remove-Item -LiteralPath $currentLogPath -Force -ErrorAction SilentlyContinue
    $currentProgressBar.Style = 'Blocks'
    $currentProgressBar.MarqueeAnimationSpeed = 0
    $currentProgressBar.Value = 100
    $script:currentProcess = $null
    $script:currentEntry = $null
    $script:currentLogPath = $null
    $script:completedOperations++
    Update-OverallProgress

    Start-NextOperation
}

function Parse-WingetUpgradeOutput {
    param([string[]]$Lines)

    $headerIndex = -1
    for ($i = 0; $i -lt $Lines.Count; $i++) {
        if ($Lines[$i] -match '^\s*Name\s+Id\s+Version\s+Available\s+Source\s*$') {
            $headerIndex = $i
            break
        }
    }

    if ($headerIndex -lt 0) {
        return @()
    }

    $header = $Lines[$headerIndex]
    $idStart = $header.IndexOf('Id')
    $versionStart = $header.IndexOf('Version')
    $availableStart = $header.IndexOf('Available')
    $sourceStart = $header.IndexOf('Source')
    $updates = @()

    for ($i = $headerIndex + 1; $i -lt $Lines.Count; $i++) {
        $line = $Lines[$i]

        if ([string]::IsNullOrWhiteSpace($line)) {
            continue
        }

        if ($line -match '^\s*-+\s*$') {
            continue
        }

        if ($line -match '^\d+\s+upgrades?\s+available') {
            continue
        }

        if ($line.Length -le $sourceStart) {
            continue
        }

        $name = $line.Substring(0, $idStart).Trim()
        $id = $line.Substring($idStart, $versionStart - $idStart).Trim()
        $version = $line.Substring($versionStart, $availableStart - $versionStart).Trim()
        $available = $line.Substring($availableStart, $sourceStart - $availableStart).Trim()
        $source = $line.Substring($sourceStart).Trim()

        if (-not $name -or -not $id -or -not $available) {
            continue
        }

        $updates += [pscustomobject]@{
            Name      = $name
            Id        = $id
            Version   = $version
            Available = $available
            Source    = $source
            Operation = 'upgrade'
        }
    }

    return $updates | Sort-Object Name
}

function Start-UpdateScan {
    $updatesList.Items.Clear()
    $updatesInfoLabel.Text = 'Scanning installed packages for updates...'
    Reset-CurrentProgress 'Current task: scanning updates'
    $currentProgressBar.Style = 'Marquee'
    $currentProgressBar.MarqueeAnimationSpeed = 30
    $overallProgressBar.Value = 0
    $overallProgressLabel.Text = 'Overall progress: scanning'
    $statusLabel.Text = 'Scanning for updates...'
    Add-LogLine 'Scanning installed packages for available updates...'
    Set-ControlsEnabled $false

    try {
        $started = Start-CommandProcess -CommandLine 'winget upgrade --accept-source-agreements' -LogPrefix 'WingetUpgradeScan'
        $script:scanProcess = $started.Process
        $script:scanLogPath = $started.LogPath
        $scanTimer.Start()
    }
    catch {
        Set-ControlsEnabled $true
        Reset-CurrentProgress 'Current task: scan failed'
        $statusLabel.Text = 'Failed to start update scan.'
        Add-LogLine "Failed to start update scan: $($_.Exception.Message)"
    }
}

function Finish-UpdateScan {
    $scanTimer.Stop()
    $scanProcess.WaitForExit()

    $output = if (Test-Path -LiteralPath $scanLogPath) {
        Get-Content -LiteralPath $scanLogPath -ErrorAction SilentlyContinue
    }
    else {
        @()
    }

    foreach ($line in $output) {
        if (-not [string]::IsNullOrWhiteSpace($line)) {
            Add-LogLine "  $line"
        }
    }

    $updates = @(Parse-WingetUpgradeOutput $output)
    $updatesList.Items.Clear()

    foreach ($package in $updates) {
        $item = [System.Windows.Forms.ListViewItem]::new($package.Name)
        $item.Checked = $true
        $item.Tag = $package
        [void]$item.SubItems.Add($package.Id)
        [void]$item.SubItems.Add($package.Version)
        [void]$item.SubItems.Add($package.Available)
        [void]$item.SubItems.Add($package.Source)
        [void]$item.SubItems.Add('Ready')
        [void]$updatesList.Items.Add($item)
    }

    Remove-Item -LiteralPath $scanLogPath -Force -ErrorAction SilentlyContinue
    $script:scanProcess = $null
    $script:scanLogPath = $null
    Set-ControlsEnabled $true
    Reset-CurrentProgress 'Current task: idle'

    if ($updates.Count -eq 0) {
        $updatesInfoLabel.Text = 'No winget updates found.'
        $statusLabel.Text = 'No updates found.'
        $overallProgressLabel.Text = 'Overall progress: 0 of 0 (0%)'
        Add-LogLine 'No winget updates found.'
    }
    else {
        $updatesInfoLabel.Text = "$($updates.Count) update(s) available. Select packages, then click Start Update."
        $statusLabel.Text = "$($updates.Count) update(s) available."
        $overallProgressLabel.Text = "Overall progress: 0 of $($updates.Count) (0%)"
        Add-LogLine "Found $($updates.Count) update(s)."
    }
}

$operationTimer.Add_Tick({
        if ($currentProcess -and $currentProcess.HasExited) {
            Finish-CurrentOperation
        }
    })

$scanTimer.Add_Tick({
        if ($scanProcess -and $scanProcess.HasExited) {
            Finish-UpdateScan
        }
    })

$tabControl.Add_SelectedIndexChanged({
        if ($tabControl.SelectedTab -eq $updatesTab) {
            $statusLabel.Text = 'Updates tab ready.'
        }
        else {
            $statusLabel.Text = 'Install tab ready.'
        }
    })

$selectAllButton.Add_Click({
        foreach ($item in (Get-ActiveList).Items) {
            $item.Checked = $true
        }
    })

$clearButton.Add_Click({
        foreach ($item in (Get-ActiveList).Items) {
            $item.Checked = $false
        }
    })

$closeButton.Add_Click({
        if ($isBusy) {
            [System.Windows.Forms.MessageBox]::Show(
                'A winget task is still running. Wait for it to finish before closing.',
                'Busy',
                [System.Windows.Forms.MessageBoxButtons]::OK,
                [System.Windows.Forms.MessageBoxIcon]::Information
            ) | Out-Null
            return
        }

        $form.Close()
    })

$scanUpdatesButton.Add_Click({
        $logBox.Clear()
        Start-UpdateScan
    })

$startInstallButton.Add_Click({
        $selectedPackages = @()

        for ($i = 0; $i -lt $installList.Items.Count; $i++) {
            $item = $installList.Items[$i]
            $item.SubItems[3].Text = if ($item.Checked) { 'Queued' } else { 'Skipped' }

            if ($item.Checked) {
                $selectedPackages += [pscustomobject]@{
                    Index        = $i
                    List         = $installList
                    StatusColumn = 3
                    Package      = $item.Tag
                    Operation    = 'install'
                }
            }
        }

        if ($selectedPackages.Count -eq 0) {
            [System.Windows.Forms.MessageBox]::Show(
                'Select at least one package first.',
                'Nothing Selected',
                [System.Windows.Forms.MessageBoxButtons]::OK,
                [System.Windows.Forms.MessageBoxIcon]::Information
            ) | Out-Null
            return
        }

        $logBox.Clear()
        Add-LogLine "Starting install for $($selectedPackages.Count) package(s)."
        $script:operationQueue = $selectedPackages
        $script:completedOperations = 0
        $script:failedOperations = 0
        Update-OverallProgress
        Reset-CurrentProgress 'Current task: waiting'
        Set-ControlsEnabled $false
        Start-NextOperation
    })

$startUpdatesButton.Add_Click({
        $selectedPackages = @()

        for ($i = 0; $i -lt $updatesList.Items.Count; $i++) {
            $item = $updatesList.Items[$i]
            $item.SubItems[5].Text = if ($item.Checked) { 'Queued' } else { 'Skipped' }

            if ($item.Checked) {
                $selectedPackages += [pscustomobject]@{
                    Index        = $i
                    List         = $updatesList
                    StatusColumn = 5
                    Package      = $item.Tag
                    Operation    = 'upgrade'
                }
            }
        }

        if ($selectedPackages.Count -eq 0) {
            [System.Windows.Forms.MessageBox]::Show(
                'Scan for updates, then select at least one package.',
                'Nothing Selected',
                [System.Windows.Forms.MessageBoxButtons]::OK,
                [System.Windows.Forms.MessageBoxIcon]::Information
            ) | Out-Null
            return
        }

        $logBox.Clear()
        Add-LogLine "Starting update for $($selectedPackages.Count) package(s)."
        $script:operationQueue = $selectedPackages
        $script:completedOperations = 0
        $script:failedOperations = 0
        Update-OverallProgress
        Reset-CurrentProgress 'Current task: waiting'
        Set-ControlsEnabled $false
        Start-NextOperation
    })

[void]$form.ShowDialog()
