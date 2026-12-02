import React, { useState, useRef, useEffect } from 'react';
import { PackageItem, UpdatePackageItem, InstalledPackageItem, LogEntry, InstallOptions, SystemStatus, CatalogPreset } from './types';
import { BUILTIN_PRESETS } from './data/presets';
import { INITIAL_PACKAGES } from './data/packages';
import { executeLiveWingetStream, terminateProcess, scanInstalledPackages, listWingetPins, pinWingetPackage, unpinWingetPackage } from './utils/winget';
import { translateWingetExitCode } from './utils/wingetErrorCodes';
import { isTauriApp, checkTauriSystemStatus, scanTauriUpdates, cancelTauriExecution, relaunchTauriAsAdmin } from './utils/tauriBridge';
import { Header } from './components/Header';
import { ToastContainer, ToastItem } from './components/ToastContainer';
import { useTheme } from './hooks/useTheme';
import { InstallTab } from './components/InstallTab';
import { UpdatesTab } from './components/UpdatesTab';
import { UninstallTab } from './components/UninstallTab';
import { LogViewer } from './components/LogViewer';
import { ProgressSection } from './components/ProgressSection';
import { ScriptPreviewModal } from './components/ScriptPreviewModal';
import { OptionsModal } from './components/OptionsModal';
import { DesktopBuildModal } from './components/DesktopBuildModal';
import { PackageCheck, Layers, Trash2, AlertCircle, RefreshCw, XCircle, Check } from 'lucide-react';

const STORAGE_KEY = 'winget_gui_package_list_v1';

export function App() {
  const [packages, setPackages] = useState<PackageItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((pkg: PackageItem) => ({
            ...pkg,
            status: 'Ready',
          }));
        }
      }
    } catch (e) {
      console.warn('Failed to restore packages from localStorage:', e);
    }

    return INITIAL_PACKAGES.map((pkg) => ({
      ...pkg,
      checked: true,
      status: 'Ready',
    }));
  });

  // Automatically save packages to localStorage whenever modified (added, removed, toggled)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(packages));
    } catch (e) {
      console.warn('Failed to save packages to localStorage:', e);
    }
  }, [packages]);

  const [updates, setUpdates] = useState<UpdatePackageItem[]>([]);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [installedPackages, setInstalledPackages] = useState<InstalledPackageItem[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const { theme, cycleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'install' | 'updates' | 'uninstall'>('install');
  const [activePresetId, setActivePresetId] = useState<string | null>('all');
  const [customPresets, setCustomPresets] = useState<CatalogPreset[]>(() => {
    try {
      const saved = localStorage.getItem('winget_gui_custom_presets_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);

  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init-1',
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      level: 'INFO',
      message: 'Winget Package Manager v1.1.0 initialized for live system execution.',
    },
  ]);

  const [options, setOptions] = useState<InstallOptions>({
    silent: true,
    acceptAgreements: true,
    force: true,
    includeUnknown: true,
    closeConflictingProcesses: true,
  });

  const [isBusy, setIsBusy] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [completedOperations, setCompletedOperations] = useState(0);
  const [totalOperations, setTotalOperations] = useState(0);
  const [currentTaskText, setCurrentTaskText] = useState('Current task: idle');
  const [statusText, setStatusText] = useState('Ready.');

  const [showScriptPreview, setShowScriptPreview] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showDesktopBuild, setShowDesktopBuild] = useState(false);

  // Active conflict / error notice for quick fix & retry banner
  const [activeErrorNotice, setActiveErrorNotice] = useState<{
    pkgId: string;
    pkgName: string;
    code: number;
    hex: string;
    title: string;
    description: string;
    suggestedKillProcess?: string;
    quickActionLabel?: string;
    type: 'install' | 'upgrade';
  } | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const pendingLogsRef = useRef<LogEntry[]>([]);
  const logBatchTimerRef = useRef<any>(null);

  const flushPendingLogs = () => {
    if (pendingLogsRef.current.length === 0) return;
    const batch = pendingLogsRef.current;
    pendingLogsRef.current = [];
    setLogs((prev) => {
      const combined = [...prev, ...batch];
      return combined.length > 2000 ? combined.slice(combined.length - 2000) : combined;
    });
  };

  const addLog = (message: string, level: LogEntry['level'] = 'INFO', details?: string[]) => {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });
    pendingLogsRef.current.push({
      id: `${Date.now()}-${Math.random()}`,
      timestamp,
      level,
      message,
      details,
    });

    if (!logBatchTimerRef.current) {
      logBatchTimerRef.current = setTimeout(() => {
        logBatchTimerRef.current = null;
        flushPendingLogs();
      }, 40);
    }
  };

  useEffect(() => {
    return () => {
      if (logBatchTimerRef.current) {
        clearTimeout(logBatchTimerRef.current);
      }
    };
  }, []);

  // Fetch system status on mount (Tauri Desktop or Express Web Server)
  useEffect(() => {
    if (isTauriApp()) {
      checkTauriSystemStatus()
        .then((status) => {
          if (status) {
            setSystemStatus(status);
            addLog(
              `Tauri Desktop Native active: Windows Package Manager (${status.wingetVersion || 'active'}) running natively.`,
              'SUCCESS'
            );
          }
        })
        .catch((e) => {
          console.warn('Tauri status check failed:', e);
        });
      return;
    }

    fetch('/api/system/status')
      .then((res) => res.json())
      .then((status: SystemStatus) => {
        setSystemStatus(status);
        if (status.wingetAvailable) {
          addLog(
            `Live system connected: Windows Package Manager (${status.wingetVersion || 'active'}) detected on PATH.`,
            'SUCCESS'
          );
        } else {
          addLog(
            `Host platform is '${status.platform}'. Windows Package Manager (winget) is not installed on this host environment.`,
            'WARNING',
            [
              'If running locally on Windows: ensure winget is installed and on your PATH.',
              'You can build a native Windows standalone app using the "Desktop App (Tauri)" button.',
              'You can run batch installations directly on Windows using the "View Script" button.',
            ]
          );
        }
      })
      .catch((err) => {
        addLog(`Could not query host system status: ${err.message}`, 'WARNING');
      });
  }, []);

  const handleTabChange = (tab: 'install' | 'updates' | 'uninstall') => {
    setActiveTab(tab);
    setStatusText(
      tab === 'install'
        ? 'Install tab ready.'
        : tab === 'updates'
        ? 'Updates tab ready.'
        : 'Uninstall tab ready.'
    );
  };

  const addToast = (message: string, type: ToastItem['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const handleTogglePin = async (id: string) => {
    const isPinned = pinnedIds.includes(id);
    const res = isPinned ? await unpinWingetPackage(id) : await pinWingetPackage(id);
    if (res.success) {
      setPinnedIds((prev) => (isPinned ? prev.filter((p) => p !== id) : [...prev, id]));
      addToast(isPinned ? `Unpinned ${id}` : `Pinned ${id}`, 'success');
      addLog(isPinned ? `Unpinned package ${id}.` : `Pinned package ${id} (excluded from upgrades).`, 'INFO');
    } else {
      addToast(res.message || `Failed to ${isPinned ? 'unpin' : 'pin'} ${id}`, 'error');
      addLog(res.message || `Failed to ${isPinned ? 'unpin' : 'pin'} ${id}.`, 'WARNING');
    }
  };

  const handleElevate = async () => {
    addLog('Requesting UAC elevation to relaunch as Administrator...', 'INFO');
    try {
      if (isTauriApp()) {
        const res = await relaunchTauriAsAdmin();
        if (!res.success) {
          addLog(res.message || 'Elevation cancelled or failed.', 'WARNING');
        }
      } else {
        const res = await fetch('/api/system/elevate', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
          addLog(data.message || 'Elevated server launched.', 'SUCCESS');
        } else {
          addLog(data.message || 'Elevation cancelled or failed.', 'WARNING');
        }
      }
    } catch (err: any) {
      addLog(`Elevation failed: ${err?.message || String(err)}`, 'ERROR');
    }
  };

  const handleTogglePackage = (id: string) => {
    setPackages((prev) =>
      prev.map((pkg) => (pkg.id === id ? { ...pkg, checked: !pkg.checked } : pkg))
    );
    setActivePresetId(null);
  };

  const handleToggleUpdate = (id: string) => {
    setUpdates((prev) =>
      prev.map((up) => (up.id === id ? { ...up, checked: !up.checked } : up))
    );
  };

  const handleToggleInstalled = (id: string) => {
    setInstalledPackages((prev) =>
      prev.map((pkg) => (pkg.id === id ? { ...pkg, checked: !pkg.checked } : pkg))
    );
  };

  const handleToggleCategory = (category: string, select: boolean) => {
    setPackages((prev) =>
      prev.map((pkg) =>
        (pkg.category || 'System Utilities') === category ? { ...pkg, checked: select } : pkg
      )
    );
  };

  const handleAddPackage = (newPkg: PackageItem) => {
    setPackages((prev) => [newPkg, ...prev]);
    addLog(`Added custom package '${newPkg.name}' (${newPkg.id}) to catalog.`, 'INFO');
  };

  const handleRemovePackage = (id: string) => {
    const pkg = packages.find((p) => p.id === id);
    setPackages((prev) => prev.filter((p) => p.id !== id));
    if (pkg) {
      addLog(`Removed package '${pkg.name}' from catalog.`, 'INFO');
    }
  };

  const handleSelectAll = () => {
    if (activeTab === 'install') {
      setPackages((prev) => prev.map((p) => ({ ...p, checked: true })));
    } else if (activeTab === 'updates') {
      setUpdates((prev) => prev.map((u) => ({ ...u, checked: true })));
    } else {
      setInstalledPackages((prev) => prev.map((i) => ({ ...i, checked: true })));
    }
  };

  const handleClearAll = () => {
    if (activeTab === 'install') {
      setPackages((prev) => prev.map((p) => ({ ...p, checked: false })));
    } else if (activeTab === 'updates') {
      setUpdates((prev) => prev.map((u) => ({ ...u, checked: false })));
    } else {
      setInstalledPackages((prev) => prev.map((i) => ({ ...i, checked: false })));
    }
  };

  const handleResetStatus = () => {
    setPackages((prev) => prev.map((p) => ({ ...p, status: 'Ready' })));
    setUpdates((prev) => prev.map((u) => ({ ...u, status: 'Ready' })));
    setInstalledPackages((prev) => prev.map((i) => ({ ...i, status: 'Ready' })));
    setCompletedOperations(0);
    setTotalOperations(0);
    setCurrentTaskText('Current task: idle');
    setStatusText('Ready.');
    addLog('Reset all status indicators to Ready.', 'INFO');
  };

  const handleRestoreDefaultCatalog = () => {
    const defaults = INITIAL_PACKAGES.map((pkg) => ({
      ...pkg,
      checked: true,
      status: 'Ready' as const,
    }));
    setPackages(defaults);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
    } catch {}
    setActivePresetId('all');
    addLog(`Restored default catalog with ${defaults.length} packages.`, 'INFO');
  };

  const handleApplyPreset = (preset: CatalogPreset) => {
    const targetIds = new Set(preset.packageIds);
    setPackages((prev) =>
      prev.map((pkg) => ({
        ...pkg,
        checked: targetIds.has(pkg.id),
      }))
    );
    setActivePresetId(preset.id);
    const count = packages.filter((p) => targetIds.has(p.id)).length;
    addLog(`Applied catalog preset '${preset.name}' (${count} package(s) selected).`, 'INFO');
  };

  const handleSaveCustomPreset = (name: string, description?: string) => {
    const selectedIds = packages.filter((p) => p.checked).map((p) => p.id);
    if (selectedIds.length === 0) {
      addLog('Cannot save an empty preset. Please select at least one package.', 'WARNING');
      return;
    }
    const newPreset: CatalogPreset = {
      id: `custom-${Date.now()}`,
      name,
      description: description || `Custom profile with ${selectedIds.length} package(s)`,
      packageIds: selectedIds,
      isCustom: true,
    };
    const updated = [...customPresets, newPreset];
    setCustomPresets(updated);
    try {
      localStorage.setItem('winget_gui_custom_presets_v1', JSON.stringify(updated));
    } catch {}
    setActivePresetId(newPreset.id);
    addLog(`Saved custom preset '${name}' with ${selectedIds.length} package(s).`, 'SUCCESS');
  };

  const handleDeleteCustomPreset = (presetId: string) => {
    const updated = customPresets.filter((p) => p.id !== presetId);
    setCustomPresets(updated);
    try {
      localStorage.setItem('winget_gui_custom_presets_v1', JSON.stringify(updated));
    } catch {}
    if (activePresetId === presetId) {
      setActivePresetId(null);
    }
    addLog('Deleted custom preset.', 'INFO');
  };

  const handleCancelOperation = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (isTauriApp()) {
      cancelTauriExecution().catch(() => {});
    } else {
      fetch('/api/winget/cancel', { method: 'POST' }).catch(() => {});
    }
    setIsBusy(false);
    setCurrentTaskText('Current task: cancelled');
    setStatusText('Task cancelled by user.');
    addLog('Active installation cancelled by user.', 'WARNING');
  };

  // Run Real Live Batch Install
  const handleStartInstall = async () => {
    const selected = packages.filter((p) => p.checked);
    if (selected.length === 0) {
      setStatusText('Please select at least one package first.');
      addLog('No packages selected for installation.', 'WARNING');
      return;
    }

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    setIsBusy(true);
    setCompletedOperations(0);
    setTotalOperations(selected.length);
    setCurrentTaskText('Current task: initializing live execution');
    addLog(`Starting live installation for ${selected.length} package(s)...`, 'INFO');

    // Update statuses in list
    setPackages((prev) =>
      prev.map((pkg) => ({
        ...pkg,
        status: pkg.checked ? 'Queued' : 'Skipped',
      }))
    );

    let succeeded = 0;
    let failed = 0;

    for (let i = 0; i < selected.length; i++) {
      if (abortController.signal.aborted) break;

      const currentPkg = selected[i];
      const taskNum = i + 1;
      const total = selected.length;

      // Mark current as Installing
      setPackages((prev) =>
        prev.map((p) => (p.id === currentPkg.id ? { ...p, status: 'Installing' } : p))
      );

      setCurrentTaskText(`Current task: ${taskNum} of ${total} - ${currentPkg.name}`);
      setStatusText(`Installing ${taskNum} of ${total}: ${currentPkg.name}...`);
      addLog(`[${taskNum}/${total}] Launching winget for ${currentPkg.name} (${currentPkg.id})...`, 'INFO');

      // Live streaming execution from actual system
      const result = await executeLiveWingetStream(
        'install',
        currentPkg,
        options,
        (line, level) => addLog(line, level),
        abortController.signal
      );

      if (abortController.signal.aborted) break;

      if (result.success) {
        succeeded++;
        setPackages((prev) =>
          prev.map((p) => (p.id === currentPkg.id ? { ...p, status: 'Done' } : p))
        );
        addLog(`[SUCCESS] ${currentPkg.name} completed successfully.`, 'SUCCESS');
      } else {
        failed++;
        const errorInfo = translateWingetExitCode(result.exitCode, currentPkg.id);
        setPackages((prev) =>
          prev.map((p) => (p.id === currentPkg.id ? { ...p, status: 'Failed' } : p))
        );
        addLog(
          `[FAILED] ${currentPkg.name} finished with exit code ${result.exitCode} (${errorInfo.hex}): ${errorInfo.title}`,
          'ERROR',
          [errorInfo.description, ...errorInfo.remediation]
        );
        setActiveErrorNotice({
          pkgId: currentPkg.id,
          pkgName: currentPkg.name,
          code: result.exitCode,
          hex: errorInfo.hex,
          title: errorInfo.title,
          description: errorInfo.description,
          suggestedKillProcess: errorInfo.suggestedKillProcess,
          quickActionLabel: errorInfo.quickActionLabel,
          type: 'install',
        });
      }

      setCompletedOperations(i + 1);
    }

    setIsBusy(false);
    abortControllerRef.current = null;

    if (!abortController.signal.aborted) {
      setCurrentTaskText('Current task: done');
      setStatusText(`Finished: ${succeeded} succeeded, ${failed} failed.`);
      addLog(`Batch execution finished: ${succeeded} succeeded, ${failed} failed out of ${selected.length} total.`, succeeded > 0 && failed === 0 ? 'SUCCESS' : 'INFO');
    }
  };

  // Run Real Live Updates Scan (Tauri Desktop or Express backend)
  const handleScanUpdates = async () => {
    setIsScanning(true);
    setCurrentTaskText('Current task: querying winget upgrade');
    setStatusText('Running live scan for updates...');
    addLog('Executing `winget upgrade --accept-source-agreements` on live host...', 'INFO');

    try {
      let data: {
        wingetAvailable: boolean;
        updates: any[];
        error?: string;
      };

      if (isTauriApp()) {
        data = await scanTauriUpdates();
      } else {
        const res = await fetch('/api/winget/scan');
        data = await res.json();
      }

      setIsScanning(false);
      setCurrentTaskText('Current task: idle');

      if (!data.wingetAvailable) {
        setStatusText(data.error || 'Winget is not available on this host.');
        addLog(data.error || 'Live scan requires Windows Package Manager.', 'WARNING');
        return;
      }

      if (data.updates && data.updates.length > 0) {
        setUpdates(
          data.updates.map((u: any) => ({
            ...u,
            checked: true,
            status: 'Ready',
          }))
        );
        setStatusText(`Scan complete: ${data.updates.length} update(s) available.`);
        addLog(`Scan complete: Found ${data.updates.length} available package update(s).`, 'SUCCESS');
      } else {
        setUpdates([]);
        setStatusText('No updates available on this PC.');
        addLog('Winget reported 0 upgradable packages.', 'INFO');
      }
    } catch (err: any) {
      setIsScanning(false);
      setCurrentTaskText('Current task: scan error');
      setStatusText(`Scan failed: ${err.message}`);
      addLog(`Error querying winget updates: ${err.message}`, 'ERROR');
    }
  };

  // Run Real Live Upgrade Batch
  const handleStartUpdates = async () => {
    const selected = updates.filter((u) => u.checked);
    if (selected.length === 0) {
      setStatusText('Scan for updates, then select at least one package.');
      addLog('No updates selected for upgrade.', 'WARNING');
      return;
    }

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    setIsBusy(true);
    setCompletedOperations(0);
    setTotalOperations(selected.length);
    setCurrentTaskText('Current task: initializing live upgrade');
    addLog(`Starting live upgrade for ${selected.length} package(s)...`, 'INFO');

    setUpdates((prev) =>
      prev.map((u) => ({
        ...u,
        status: u.checked ? 'Queued' : 'Skipped',
      }))
    );

    let succeeded = 0;
    let failed = 0;

    for (let i = 0; i < selected.length; i++) {
      if (abortController.signal.aborted) break;

      const currentPkg = selected[i];
      const taskNum = i + 1;
      const total = selected.length;

      setUpdates((prev) =>
        prev.map((u) => (u.id === currentPkg.id ? { ...u, status: 'Updating' } : u))
      );

      setCurrentTaskText(`Current task: ${taskNum} of ${total} - ${currentPkg.name}`);
      setStatusText(`Upgrading ${taskNum} of ${total}: ${currentPkg.name}...`);
      addLog(`[${taskNum}/${total}] Launching winget upgrade for ${currentPkg.name}...`, 'INFO');

      const result = await executeLiveWingetStream(
        'upgrade',
        currentPkg,
        options,
        (line, level) => addLog(line, level),
        abortController.signal
      );

      if (abortController.signal.aborted) break;

      if (result.success) {
        succeeded++;
        setUpdates((prev) =>
          prev.map((u) =>
            u.id === currentPkg.id ? { ...u, status: 'Done', version: u.available } : u
          )
        );
        addLog(`[SUCCESS] ${currentPkg.name} upgraded successfully.`, 'SUCCESS');
      } else {
        failed++;
        const errorInfo = translateWingetExitCode(result.exitCode, currentPkg.id);
        setUpdates((prev) =>
          prev.map((u) => (u.id === currentPkg.id ? { ...u, status: 'Failed' } : u))
        );
        addLog(
          `[FAILED] Upgrade for ${currentPkg.name} finished with exit code ${result.exitCode} (${errorInfo.hex}): ${errorInfo.title}`,
          'ERROR',
          [errorInfo.description, ...errorInfo.remediation]
        );
        setActiveErrorNotice({
          pkgId: currentPkg.id,
          pkgName: currentPkg.name,
          code: result.exitCode,
          hex: errorInfo.hex,
          title: errorInfo.title,
          description: errorInfo.description,
          suggestedKillProcess: errorInfo.suggestedKillProcess,
          quickActionLabel: errorInfo.quickActionLabel,
          type: 'upgrade',
        });
      }

      setCompletedOperations(i + 1);
    }

    setIsBusy(false);
    abortControllerRef.current = null;

      if (!abortController.signal.aborted) {
      setCurrentTaskText('Current task: done');
      setStatusText(`Upgrade run finished: ${succeeded} updated, ${failed} failed.`);
      addLog(`Batch update completed: ${succeeded} upgraded, ${failed} failed.`, 'INFO');
    }
  };

  // Run Real Live Installed Packages Scan (Tauri Desktop or Express backend)
  const handleScanInstalled = async () => {
    setIsScanning(true);
    setCurrentTaskText('Current task: querying winget list');
    setStatusText('Running live scan for installed Winget packages...');
    addLog('Executing `winget list --source winget --accept-source-agreements` on live host...', 'INFO');

    try {
      const data = await scanInstalledPackages();

      setIsScanning(false);
      setCurrentTaskText('Current task: idle');

      if (!data.wingetAvailable) {
        setStatusText(data.error || 'Winget is not available on this host.');
        addLog(data.error || 'Live scan requires Windows Package Manager.', 'WARNING');
        return;
      }

      if (data.packages && data.packages.length > 0) {
        setInstalledPackages(
          data.packages.map((item) => ({
            ...item,
            checked: false,
            status: 'Ready',
          }))
        );
        setStatusText(`Scan complete: Found ${data.packages.length} installed Winget package(s).`);
        addLog(`Scan complete: Found ${data.packages.length} installed Winget package(s) on system.`, 'SUCCESS');
      } else {
        setInstalledPackages([]);
        setStatusText('No Winget packages found or empty winget list.');
        addLog('Winget reported 0 installed packages for winget source.', 'INFO');
      }
    } catch (err: any) {
      setIsScanning(false);
      setCurrentTaskText('Current task: scan error');
      setStatusText(`Scan failed: ${err.message}`);
      addLog(`Error querying winget installed list: ${err.message}`, 'ERROR');
    }
  };

  // Run Real Live Batch Uninstall
  const handleStartUninstall = async () => {
    const selected = installedPackages.filter((p) => p.checked);
    if (selected.length === 0) {
      setStatusText('Scan installed packages, then select at least one to uninstall.');
      addLog('No packages selected for uninstallation.', 'WARNING');
      return;
    }

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    setIsBusy(true);
    setCompletedOperations(0);
    setTotalOperations(selected.length);
    setCurrentTaskText('Current task: initializing live uninstall');
    addLog(`Starting live uninstallation for ${selected.length} package(s)...`, 'WARNING');

    setInstalledPackages((prev) =>
      prev.map((item) => ({
        ...item,
        status: item.checked ? 'Queued' : 'Skipped',
      }))
    );

    let succeeded = 0;
    let failed = 0;

    for (let i = 0; i < selected.length; i++) {
      if (abortController.signal.aborted) break;

      const currentPkg = selected[i];
      const taskNum = i + 1;
      const total = selected.length;

      setInstalledPackages((prev) =>
        prev.map((p) => (p.id === currentPkg.id ? { ...p, status: 'Uninstalling' } : p))
      );

      setCurrentTaskText(`Current task: ${taskNum} of ${total} - Uninstalling ${currentPkg.name}`);
      setStatusText(`Uninstalling ${taskNum} of ${total}: ${currentPkg.name}...`);
      addLog(`[${taskNum}/${total}] Launching winget uninstall for ${currentPkg.name} (${currentPkg.id})...`, 'WARNING');

      const result = await executeLiveWingetStream(
        'uninstall',
        currentPkg,
        options,
        (line, level) => addLog(line, level),
        abortController.signal
      );

      if (abortController.signal.aborted) break;

      if (result.success) {
        succeeded++;
        setInstalledPackages((prev) =>
          prev.map((p) => (p.id === currentPkg.id ? { ...p, status: 'Done' } : p))
        );
        addLog(`[SUCCESS] ${currentPkg.name} uninstalled successfully.`, 'SUCCESS');
      } else {
        failed++;
        const errorInfo = translateWingetExitCode(result.exitCode, currentPkg.id);
        setInstalledPackages((prev) =>
          prev.map((p) => (p.id === currentPkg.id ? { ...p, status: 'Failed' } : p))
        );
        addLog(
          `[FAILED] Uninstallation for ${currentPkg.name} finished with exit code ${result.exitCode} (${errorInfo.hex}): ${errorInfo.title}`,
          'ERROR',
          [errorInfo.description, ...errorInfo.remediation]
        );
      }

      setCompletedOperations(i + 1);
    }

    setIsBusy(false);
    abortControllerRef.current = null;

    if (!abortController.signal.aborted) {
      setCurrentTaskText('Current task: done');
      setStatusText(`Uninstall run finished: ${succeeded} uninstalled, ${failed} failed.`);
      addLog(`Batch uninstall completed: ${succeeded} removed, ${failed} failed.`, 'INFO');
    }
  };

  // Single package uninstallation (invoked directly from InstallTab or UninstallTab)
  const handleUninstallSinglePackage = async (pkg: { id: string; name: string; source?: string }) => {
    setIsBusy(true);
    setCurrentTaskText(`Uninstalling: ${pkg.name}...`);
    setStatusText(`Uninstalling ${pkg.name}...`);
    addLog(`Launching winget uninstall for ${pkg.name} (${pkg.id})...`, 'WARNING');

    // Update statuses across both lists if present
    setPackages((prev) =>
      prev.map((p) => (p.id === pkg.id ? { ...p, status: 'Uninstalling' } : p))
    );
    setInstalledPackages((prev) =>
      prev.map((p) => (p.id === pkg.id ? { ...p, status: 'Uninstalling' } : p))
    );

    const result = await executeLiveWingetStream(
      'uninstall',
      pkg,
      options,
      (line, level) => addLog(line, level)
    );

    setIsBusy(false);

    if (result.success) {
      addLog(`[SUCCESS] ${pkg.name} uninstalled successfully!`, 'SUCCESS');
      setStatusText(`${pkg.name} uninstalled.`);
      setPackages((prev) =>
        prev.map((p) => (p.id === pkg.id ? { ...p, status: 'Ready' } : p))
      );
      setInstalledPackages((prev) =>
        prev.map((p) => (p.id === pkg.id ? { ...p, status: 'Done' } : p))
      );
    } else {
      const errorInfo = translateWingetExitCode(result.exitCode, pkg.id);
      addLog(
        `[UNINSTALL FAILED] ${pkg.name} exited with code ${result.exitCode} (${errorInfo.hex}): ${errorInfo.title}`,
        'ERROR',
        [errorInfo.description, ...errorInfo.remediation]
      );
      setStatusText(`Uninstall failed for ${pkg.name}.`);
      setPackages((prev) =>
        prev.map((p) => (p.id === pkg.id ? { ...p, status: 'Failed' } : p))
      );
      setInstalledPackages((prev) =>
        prev.map((p) => (p.id === pkg.id ? { ...p, status: 'Failed' } : p))
      );
    }
  };

  // Retry a single package with auto-close and force flags
  const handleRetrySinglePackage = async (
    type: 'install' | 'upgrade',
    pkg: { id: string; name: string; source?: string }
  ) => {
    setIsBusy(true);
    setCurrentTaskText(`Retrying: ${pkg.name}...`);
    setStatusText(`Retrying ${pkg.name}...`);
    addLog(`Retrying ${type} for ${pkg.name} with force & conflict auto-termination...`, 'INFO');

    const retryOptions: InstallOptions = {
      ...options,
      force: true,
      closeConflictingProcesses: true,
    };

    if (type === 'upgrade') {
      setUpdates((prev) =>
        prev.map((u) => (u.id === pkg.id ? { ...u, status: 'Updating' } : u))
      );
    } else {
      setPackages((prev) =>
        prev.map((p) => (p.id === pkg.id ? { ...p, status: 'Installing' } : p))
      );
    }

    const result = await executeLiveWingetStream(
      type,
      pkg,
      retryOptions,
      (line, level) => addLog(line, level)
    );

    setIsBusy(false);

    if (result.success) {
      addLog(`[RETRY SUCCESS] ${pkg.name} completed successfully!`, 'SUCCESS');
      setStatusText(`${pkg.name} succeeded.`);
      setActiveErrorNotice(null);
      if (type === 'upgrade') {
        setUpdates((prev) =>
          prev.map((u) => (u.id === pkg.id ? { ...u, status: 'Done' } : u))
        );
      } else {
        setPackages((prev) =>
          prev.map((p) => (p.id === pkg.id ? { ...p, status: 'Done' } : p))
        );
      }
    } else {
      const errorInfo = translateWingetExitCode(result.exitCode, pkg.id);
      addLog(
        `[RETRY FAILED] ${pkg.name} exited with code ${result.exitCode} (${errorInfo.hex}): ${errorInfo.title}`,
        'ERROR',
        [errorInfo.description, ...errorInfo.remediation]
      );
      setStatusText(`Retry failed for ${pkg.name}.`);
    }
  };

  // 1-Click Quick Fix & Retry for Epic Games Launcher and FFmpeg
  const handleQuickFixAndRetry = async () => {
    if (!activeErrorNotice) return;
    const notice = activeErrorNotice;

    if (notice.suggestedKillProcess) {
      addLog(`Terminating conflicting process (${notice.suggestedKillProcess})...`, 'WARNING');
      const killed = await terminateProcess(notice.suggestedKillProcess);
      if (killed) {
        addLog(`Terminated ${notice.suggestedKillProcess} cleanly. Retrying package...`, 'SUCCESS');
      } else {
        addLog(`Executed termination request for ${notice.suggestedKillProcess}. Retrying now...`, 'INFO');
      }
    }

    setActiveErrorNotice(null);
    handleRetrySinglePackage(notice.type, { id: notice.pkgId, name: notice.pkgName });
  };

  // Export packages.json
  const handleExportJson = () => {
    const data = {
      $schema: './public/packages.schema.json',
      packages: packages.map((p) => {
        const item: Record<string, string> = { id: p.id, name: p.name };
        if (p.source && p.source !== 'winget') item.source = p.source;
        return item;
      }),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'packages.json';
    a.click();
    URL.revokeObjectURL(url);
    addLog('Exported current package catalog to packages.json (linked to public/packages.schema.json).', 'INFO');
  };

  // Import packages.json
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        if (parsed && Array.isArray(parsed.packages) && parsed.packages.length > 0) {
          const idRegex = /^[A-Za-z0-9._+-]+$/;
          for (const [idx, pkg] of parsed.packages.entries()) {
            if (!pkg.id || typeof pkg.id !== 'string' || !idRegex.test(pkg.id)) {
              throw new Error(`Invalid or missing "id" at index ${idx} (does not match packages.schema.json pattern)`);
            }
            if (!pkg.name || typeof pkg.name !== 'string') {
              throw new Error(`Invalid or missing "name" for package "${pkg.id}"`);
            }
            if (pkg.source && pkg.source !== 'winget' && pkg.source !== 'msstore') {
              throw new Error(`Unsupported "source" ("${pkg.source}") for package "${pkg.id}". Expected "winget" or "msstore".`);
            }
          }

          const imported: PackageItem[] = parsed.packages.map((pkg: any) => ({
            id: pkg.id,
            name: pkg.name,
            source: pkg.source,
            category: pkg.category || 'System Utilities',
            checked: true,
            status: 'Ready',
          }));
          setPackages(imported);
          addLog(`Successfully validated and imported ${imported.length} packages from JSON file.`, 'SUCCESS');
        } else {
          addLog('JSON file failed validation: must contain a non-empty "packages" array.', 'ERROR');
        }
      } catch (err: any) {
        addLog(`Schema validation failed for imported JSON file: ${err.message}`, 'ERROR');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const selectedPackages = packages.filter((p) => p.checked);

  // Keep latest handlers in a ref for clean global keydown listener execution
  const shortcutHandlersRef = useRef({
    activeTab,
    isBusy,
    isScanning,
    showScriptPreview,
    showOptions,
    showDesktopBuild,
    handleStartInstall,
    handleStartUpdates,
    handleStartUninstall,
    handleResetStatus,
    handleScanUpdates,
    handleScanInstalled,
    handleTabChange,
  });

  useEffect(() => {
    shortcutHandlersRef.current = {
      activeTab,
      isBusy,
      isScanning,
      showScriptPreview,
      showOptions,
      showDesktopBuild,
      handleStartInstall,
      handleStartUpdates,
      handleStartUninstall,
      handleResetStatus,
      handleScanUpdates,
      handleScanInstalled,
      handleTabChange,
    };
  });

  // Global Keyboard Shortcuts: Ctrl+S (Start), Ctrl+R (Reset), Ctrl+F (Scan Updates/Installed), Ctrl+1/2/3 (Switch Tabs), Escape (Close Modal)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const state = shortcutHandlersRef.current;

      if (e.key === 'Escape') {
        if (state.showScriptPreview) {
          setShowScriptPreview(false);
          return;
        }
        if (state.showOptions) {
          setShowOptions(false);
          return;
        }
        if (state.showDesktopBuild) {
          setShowDesktopBuild(false);
          return;
        }
        return;
      }

      // Ignore shortcuts if a modal is open or user is typing inside an input/textarea/select
      if (state.showScriptPreview || state.showOptions || state.showDesktopBuild) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
        const key = e.key.toLowerCase();

        if (key === 's') {
          e.preventDefault();
          if (!state.isBusy) {
            const actionLabel =
              state.activeTab === 'install'
                ? 'Start Install'
                : state.activeTab === 'updates'
                ? 'Start Update'
                : 'Start Uninstall';
            addLog(`[Shortcut Ctrl+S] Triggered ${actionLabel}.`, 'INFO');
            if (state.activeTab === 'install') {
              state.handleStartInstall();
            } else if (state.activeTab === 'updates') {
              state.handleStartUpdates();
            } else {
              state.handleStartUninstall();
            }
          }
        } else if (key === 'r') {
          e.preventDefault();
          if (!state.isBusy) {
            addLog('[Shortcut Ctrl+R] Triggered Reset Status.', 'INFO');
            state.handleResetStatus();
          }
        } else if (key === 'f') {
          e.preventDefault();
          if (!state.isBusy && !state.isScanning) {
            if (state.activeTab === 'uninstall') {
              addLog('[Shortcut Ctrl+F] Triggered Scan Installed Packages.', 'INFO');
              state.handleScanInstalled();
            } else {
              addLog('[Shortcut Ctrl+F] Triggered Scan Updates.', 'INFO');
              if (state.activeTab !== 'updates') {
                state.handleTabChange('updates');
              }
              state.handleScanUpdates();
            }
          }
        } else if (key === '1') {
          e.preventDefault();
          state.handleTabChange('install');
        } else if (key === '2') {
          e.preventDefault();
          state.handleTabChange('updates');
        } else if (key === '3') {
          e.preventDefault();
          state.handleTabChange('uninstall');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col antialiased">
      <Header
        onOpenSettings={() => setShowOptions(true)}
        onOpenScriptPreview={() => setShowScriptPreview(true)}
        onOpenDesktopBuild={() => setShowDesktopBuild(true)}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onElevate={handleElevate}
        theme={theme}
        onCycleTheme={cycleTheme}
        packageCount={packages.length}
        selectedCount={selectedPackages.length}
        systemStatus={systemStatus}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 flex flex-col gap-5">
        {/* Main Tabs Navigation */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleTabChange('install')}
              title="Switch to Install Packages tab (Ctrl+1)"
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activeTab === 'install'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-1 ring-blue-500/50'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <PackageCheck className="w-4 h-4" />
              <span>Install Packages</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  activeTab === 'install' ? 'bg-blue-800 text-blue-200' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {packages.length}
              </span>
              <kbd className="hidden md:inline-block ml-0.5 px-1.5 py-0.2 text-[10px] font-mono rounded bg-black/25 text-slate-300 border border-white/10">
                Ctrl+1
              </kbd>
            </button>

            <button
              onClick={() => handleTabChange('updates')}
              title="Switch to Available Updates tab (Ctrl+2)"
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activeTab === 'updates'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30 ring-1 ring-sky-500/50'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Available Updates</span>
              {updates.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  {updates.length}
                </span>
              )}
              <kbd className="hidden md:inline-block ml-0.5 px-1.5 py-0.2 text-[10px] font-mono rounded bg-black/25 text-slate-300 border border-white/10">
                Ctrl+2
              </kbd>
            </button>

            <button
              onClick={() => handleTabChange('uninstall')}
              title="Switch to Uninstall Packages tab (Ctrl+3)"
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activeTab === 'uninstall'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 ring-1 ring-rose-500/50'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Trash2 className="w-4 h-4" />
              <span>Uninstall Packages</span>
              {installedPackages.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30">
                  {installedPackages.length}
                </span>
              )}
              <kbd className="hidden md:inline-block ml-0.5 px-1.5 py-0.2 text-[10px] font-mono rounded bg-black/25 text-slate-300 border border-white/10">
                Ctrl+3
              </kbd>
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 font-mono text-[10px] bg-slate-900 text-slate-300 rounded border border-slate-800">Ctrl+S</kbd>
              <span>Start</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 font-mono text-[10px] bg-slate-900 text-slate-300 rounded border border-slate-800">Ctrl+F</kbd>
              <span>Scan</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 font-mono text-[10px] bg-slate-900 text-slate-300 rounded border border-slate-800">Ctrl+R</kbd>
              <span>Reset</span>
            </span>
          </div>
        </div>

        {/* Quick-Fix & Remediation Banner for Epic Games / FFmpeg locks */}
        {activeErrorNotice && (
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-rose-950/40 via-slate-900 to-amber-950/30 border border-rose-800/60 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">Troubleshoot & Fix:</span>
                  <span className="text-xs font-semibold text-rose-300">{activeErrorNotice.title}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    {activeErrorNotice.hex} ({activeErrorNotice.code})
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  {activeErrorNotice.description}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <button
                type="button"
                onClick={handleQuickFixAndRetry}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg shadow-sm transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{activeErrorNotice.quickActionLabel || 'Terminate Process & Retry'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveErrorNotice(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
                title="Dismiss"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Content Area: Dual pane (List on Left, Log on Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Active Tab Table */}
          <div className="lg:col-span-8 flex flex-col h-[520px] md:h-[600px] overflow-hidden">
            {activeTab === 'install' ? (
              <InstallTab
                packages={packages}
                onTogglePackage={handleTogglePackage}
                onToggleCategory={handleToggleCategory}
                onAddPackage={handleAddPackage}
                onRemovePackage={handleRemovePackage}
                onUninstallPackage={handleUninstallSinglePackage}
                isBusy={isBusy}
                builtinPresets={BUILTIN_PRESETS}
                customPresets={customPresets}
                activePresetId={activePresetId}
                onApplyPreset={handleApplyPreset}
                onSaveCustomPreset={handleSaveCustomPreset}
                onDeleteCustomPreset={handleDeleteCustomPreset}
              />
            ) : activeTab === 'updates' ? (
              <UpdatesTab
                updates={updates}
                isScanning={isScanning}
                onScanUpdates={handleScanUpdates}
                onToggleUpdate={handleToggleUpdate}
                pinnedIds={pinnedIds}
                onTogglePin={handleTogglePin}
                isBusy={isBusy}
              />
            ) : (
              <UninstallTab
                installedPackages={installedPackages}
                isScanning={isScanning}
                onScanInstalled={handleScanInstalled}
                onToggleInstalled={handleToggleInstalled}
                onUninstallSingle={handleUninstallSinglePackage}
                isBusy={isBusy}
              />
            )}
          </div>

          {/* Right Log Box mimicking WinForms Log Viewer with fixed scrollable height */}
          <div className="lg:col-span-4 flex flex-col h-[520px] md:h-[600px] overflow-hidden">
            <LogViewer logs={logs} onClearLogs={() => { pendingLogsRef.current = []; setLogs([]); }} />
          </div>
        </div>

        {/* Bottom Section: Dual Progress Bars, Status Line, and Action Controls */}
        <ProgressSection
          completedCount={completedOperations}
          totalCount={totalOperations}
          currentTaskText={currentTaskText}
          isTaskActive={isBusy}
          statusText={statusText}
          activeTab={activeTab}
          isBusy={isBusy}
          onStartInstall={handleStartInstall}
          onScanUpdates={handleScanUpdates}
          onStartUpdates={handleStartUpdates}
          onScanInstalled={handleScanInstalled}
          onStartUninstall={handleStartUninstall}
          onSelectAll={handleSelectAll}
          onClearAll={handleClearAll}
          onCancel={handleCancelOperation}
          onReset={handleResetStatus}
        />
      </main>

      {/* Script Preview & CLI Export Modal */}
      <ScriptPreviewModal
        isOpen={showScriptPreview}
        onClose={() => setShowScriptPreview(false)}
        selectedPackages={selectedPackages}
        options={options}
      />

      {/* Settings & Options Modal */}
      <OptionsModal
        isOpen={showOptions}
        onClose={() => setShowOptions(false)}
        options={options}
        setOptions={setOptions}
        systemStatus={systemStatus}
        onRestoreDefaultCatalog={handleRestoreDefaultCatalog}
      />

      {/* Tauri Desktop Application Build Modal */}
      <DesktopBuildModal
        isOpen={showDesktopBuild}
        onClose={() => setShowDesktopBuild(false)}
        systemStatus={systemStatus}
      />
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export default App;
