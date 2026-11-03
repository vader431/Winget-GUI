import React, { useState, useRef, useEffect } from 'react';
import { PackageItem, UpdatePackageItem, LogEntry, InstallOptions, SystemStatus } from './types';
import { INITIAL_PACKAGES } from './data/packages';
import { executeLiveWingetStream } from './utils/winget';
import { translateWingetExitCode } from './utils/wingetErrorCodes';
import { Header } from './components/Header';
import { InstallTab } from './components/InstallTab';
import { UpdatesTab } from './components/UpdatesTab';
import { LogViewer } from './components/LogViewer';
import { ProgressSection } from './components/ProgressSection';
import { ScriptPreviewModal } from './components/ScriptPreviewModal';
import { OptionsModal } from './components/OptionsModal';
import { PackageCheck, Layers } from 'lucide-react';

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
  const [activeTab, setActiveTab] = useState<'install' | 'updates'>('install');
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);

  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init-1',
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      level: 'INFO',
      message: 'Winget Package Installer GUI initialized for live system execution.',
    },
  ]);

  const [options, setOptions] = useState<InstallOptions>({
    silent: true,
    acceptAgreements: true,
    force: true,
    includeUnknown: true,
  });

  const [isBusy, setIsBusy] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [completedOperations, setCompletedOperations] = useState(0);
  const [totalOperations, setTotalOperations] = useState(0);
  const [currentTaskText, setCurrentTaskText] = useState('Current task: idle');
  const [statusText, setStatusText] = useState('Ready.');

  const [showScriptPreview, setShowScriptPreview] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const addLog = (message: string, level: LogEntry['level'] = 'INFO', details?: string[]) => {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });
    setLogs((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        timestamp,
        level,
        message,
        details,
      },
    ]);
  };

  // Fetch real system status on mount
  useEffect(() => {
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
              'You can run batch installations directly on Windows using the "View Script" button.',
            ]
          );
        }
      })
      .catch((err) => {
        addLog(`Could not query host system status: ${err.message}`, 'WARNING');
      });
  }, []);

  const handleTabChange = (tab: 'install' | 'updates') => {
    setActiveTab(tab);
    setStatusText(tab === 'install' ? 'Install tab ready.' : 'Updates tab ready.');
  };

  const handleTogglePackage = (id: string) => {
    setPackages((prev) =>
      prev.map((pkg) => (pkg.id === id ? { ...pkg, checked: !pkg.checked } : pkg))
    );
  };

  const handleToggleUpdate = (id: string) => {
    setUpdates((prev) =>
      prev.map((up) => (up.id === id ? { ...up, checked: !up.checked } : up))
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
    } else {
      setUpdates((prev) => prev.map((u) => ({ ...u, checked: true })));
    }
  };

  const handleClearAll = () => {
    if (activeTab === 'install') {
      setPackages((prev) => prev.map((p) => ({ ...p, checked: false })));
    } else {
      setUpdates((prev) => prev.map((u) => ({ ...u, checked: false })));
    }
  };

  const handleResetStatus = () => {
    setPackages((prev) => prev.map((p) => ({ ...p, status: 'Ready' })));
    setUpdates((prev) => prev.map((u) => ({ ...u, status: 'Ready' })));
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
    addLog(`Restored default catalog with ${defaults.length} packages.`, 'INFO');
  };

  const handleCancelOperation = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    fetch('/api/winget/cancel', { method: 'POST' }).catch(() => {});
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
        const errorInfo = translateWingetExitCode(result.exitCode);
        setPackages((prev) =>
          prev.map((p) => (p.id === currentPkg.id ? { ...p, status: 'Failed' } : p))
        );
        addLog(
          `[FAILED] ${currentPkg.name} finished with exit code ${result.exitCode} (${errorInfo.hex}): ${errorInfo.title}`,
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
      setStatusText(`Finished: ${succeeded} succeeded, ${failed} failed.`);
      addLog(`Batch execution finished: ${succeeded} succeeded, ${failed} failed out of ${selected.length} total.`, succeeded > 0 && failed === 0 ? 'SUCCESS' : 'INFO');
    }
  };

  // Run Real Live Updates Scan
  const handleScanUpdates = async () => {
    setIsScanning(true);
    setCurrentTaskText('Current task: querying winget upgrade');
    setStatusText('Running live scan for updates...');
    addLog('Executing `winget upgrade --accept-source-agreements` on live host...', 'INFO');

    try {
      const res = await fetch('/api/winget/scan');
      const data = await res.json();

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
        const errorInfo = translateWingetExitCode(result.exitCode);
        setUpdates((prev) =>
          prev.map((u) => (u.id === currentPkg.id ? { ...u, status: 'Failed' } : u))
        );
        addLog(
          `[FAILED] Upgrade for ${currentPkg.name} finished with exit code ${result.exitCode} (${errorInfo.hex}): ${errorInfo.title}`,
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
      setStatusText(`Upgrade run finished: ${succeeded} updated, ${failed} failed.`);
      addLog(`Batch update completed: ${succeeded} upgraded, ${failed} failed.`, 'INFO');
    }
  };

  // Export packages.json
  const handleExportJson = () => {
    const data = {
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
    addLog('Exported current package catalog to packages.json.', 'INFO');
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
        if (parsed && Array.isArray(parsed.packages)) {
          const imported: PackageItem[] = parsed.packages.map((pkg: any) => ({
            id: pkg.id || 'unknown.id',
            name: pkg.name || pkg.id || 'Unnamed',
            source: pkg.source,
            category: 'System Utilities',
            checked: true,
            status: 'Ready',
          }));
          setPackages(imported);
          addLog(`Successfully imported ${imported.length} packages from JSON file.`, 'SUCCESS');
        } else {
          addLog('JSON file missing "packages" array schema.', 'ERROR');
        }
      } catch (err: any) {
        addLog(`Failed to parse imported JSON file: ${err.message}`, 'ERROR');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const selectedPackages = packages.filter((p) => p.checked);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col antialiased">
      <Header
        onOpenSettings={() => setShowOptions(true)}
        onOpenScriptPreview={() => setShowScriptPreview(true)}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        packageCount={packages.length}
        selectedCount={selectedPackages.length}
        systemStatus={systemStatus}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 flex flex-col gap-5">
        {/* Main Tabs Navigation */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
          <button
            onClick={() => handleTabChange('install')}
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
          </button>

          <button
            onClick={() => handleTabChange('updates')}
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
          </button>
        </div>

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
                isBusy={isBusy}
              />
            ) : (
              <UpdatesTab
                updates={updates}
                isScanning={isScanning}
                onScanUpdates={handleScanUpdates}
                onToggleUpdate={handleToggleUpdate}
                isBusy={isBusy}
              />
            )}
          </div>

          {/* Right Log Box mimicking WinForms Log Viewer with fixed scrollable height */}
          <div className="lg:col-span-4 flex flex-col h-[520px] md:h-[600px] overflow-hidden">
            <LogViewer logs={logs} onClearLogs={() => setLogs([])} />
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
    </div>
  );
}

export default App;
