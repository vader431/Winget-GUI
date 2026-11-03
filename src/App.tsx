import React, { useState, useRef, useEffect } from 'react';
import { PackageItem, UpdatePackageItem, LogEntry, InstallOptions } from './types';
import { INITIAL_PACKAGES, MOCK_SCANNED_UPDATES } from './data/packages';
import { generateSimulationLogs } from './utils/winget';
import { Header } from './components/Header';
import { InstallTab } from './components/InstallTab';
import { UpdatesTab } from './components/UpdatesTab';
import { LogViewer } from './components/LogViewer';
import { ProgressSection } from './components/ProgressSection';
import { ScriptPreviewModal } from './components/ScriptPreviewModal';
import { OptionsModal } from './components/OptionsModal';
import { PackageCheck, Layers, Sparkles } from 'lucide-react';

export function App() {
  const [packages, setPackages] = useState<PackageItem[]>(() =>
    INITIAL_PACKAGES.map((pkg) => ({
      ...pkg,
      checked: true,
      status: 'Ready',
    }))
  );

  const [updates, setUpdates] = useState<UpdatePackageItem[]>([]);
  const [activeTab, setActiveTab] = useState<'install' | 'updates'>('install');

  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init-1',
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      level: 'INFO',
      message: 'Winget Package Installer GUI initialized. 37 packages loaded from catalog.',
    },
  ]);

  const [options, setOptions] = useState<InstallOptions>({
    silent: true,
    acceptAgreements: true,
    dryRun: false,
    simulationDelayMs: 1200,
  });

  const [isBusy, setIsBusy] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [completedOperations, setCompletedOperations] = useState(0);
  const [totalOperations, setTotalOperations] = useState(0);
  const [currentTaskText, setCurrentTaskText] = useState('Current task: idle');
  const [statusText, setStatusText] = useState('Ready.');

  const [showScriptPreview, setShowScriptPreview] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const abortControllerRef = useRef<boolean>(false);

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

  const handleCancelOperation = () => {
    abortControllerRef.current = true;
    setIsBusy(false);
    setCurrentTaskText('Current task: cancelled');
    setStatusText('Task cancelled by user.');
    addLog('Operation cancelled by user.', 'WARNING');
  };

  // Run Batch Install
  const handleStartInstall = async () => {
    const selected = packages.filter((p) => p.checked);
    if (selected.length === 0) {
      setStatusText('Please select at least one package first.');
      addLog('No packages selected for installation.', 'WARNING');
      return;
    }

    abortControllerRef.current = false;
    setIsBusy(true);
    setCompletedOperations(0);
    setTotalOperations(selected.length);
    setCurrentTaskText('Current task: initializing');
    addLog(`Starting batch install for ${selected.length} package(s)...`, 'INFO');

    // Update statuses in list
    setPackages((prev) =>
      prev.map((pkg) => ({
        ...pkg,
        status: pkg.checked ? 'Queued' : 'Skipped',
      }))
    );

    let completed = 0;
    let failed = 0;

    for (let i = 0; i < selected.length; i++) {
      if (abortControllerRef.current) break;

      const currentPkg = selected[i];
      const taskNum = i + 1;
      const total = selected.length;

      // Mark current as Installing
      setPackages((prev) =>
        prev.map((p) => (p.id === currentPkg.id ? { ...p, status: 'Installing' } : p))
      );

      setCurrentTaskText(`Current task: ${taskNum} of ${total} - ${currentPkg.name}`);
      setStatusText(`Installing ${taskNum} of ${total}: ${currentPkg.name}...`);
      addLog(`[${taskNum}/${total}] Installing ${currentPkg.name} (${currentPkg.id})...`, 'INFO');

      // Simulation delay & output logs
      const simLogs = generateSimulationLogs(currentPkg, 'install');
      await new Promise((resolve) => setTimeout(resolve, options.simulationDelayMs / 2));

      if (abortControllerRef.current) break;

      addLog(`[${currentPkg.name}] Validating manifest and signature...`, 'INFO', simLogs.slice(0, 3));
      await new Promise((resolve) => setTimeout(resolve, options.simulationDelayMs / 2));

      if (abortControllerRef.current) break;

      // Finish current package
      completed++;
      setCompletedOperations(completed);
      setPackages((prev) =>
        prev.map((p) => (p.id === currentPkg.id ? { ...p, status: 'Done' } : p))
      );
      addLog(`[SUCCESS] ${currentPkg.name} installed successfully.`, 'SUCCESS', simLogs.slice(3));
    }

    setIsBusy(false);
    if (!abortControllerRef.current) {
      setCurrentTaskText('Current task: done');
      setStatusText(`All selected tasks finished (${completed} succeeded).`);
      addLog(`Batch installation completed: ${completed} succeeded, ${failed} failed.`, 'SUCCESS');
    }
  };

  // Run Updates Scan
  const handleScanUpdates = async () => {
    setIsScanning(true);
    setCurrentTaskText('Current task: scanning updates');
    setStatusText('Scanning installed packages for updates...');
    addLog('Executing `winget upgrade --accept-source-agreements`...', 'INFO');

    await new Promise((resolve) => setTimeout(resolve, 1400));

    setUpdates(MOCK_SCANNED_UPDATES.map((u) => ({ ...u, checked: true, status: 'Ready' })));
    setIsScanning(false);
    setCurrentTaskText('Current task: idle');
    setStatusText(`Found ${MOCK_SCANNED_UPDATES.length} updates available.`);
    addLog(
      `Scan complete: Found ${MOCK_SCANNED_UPDATES.length} software update(s) in repository.`,
      'SUCCESS'
    );
  };

  // Run Updates Upgrade
  const handleStartUpdates = async () => {
    const selected = updates.filter((u) => u.checked);
    if (selected.length === 0) {
      setStatusText('Scan for updates, then select at least one package.');
      addLog('No updates selected for upgrade.', 'WARNING');
      return;
    }

    abortControllerRef.current = false;
    setIsBusy(true);
    setCompletedOperations(0);
    setTotalOperations(selected.length);
    setCurrentTaskText('Current task: initializing updates');
    addLog(`Starting upgrade for ${selected.length} package(s)...`, 'INFO');

    setUpdates((prev) =>
      prev.map((u) => ({
        ...u,
        status: u.checked ? 'Queued' : 'Skipped',
      }))
    );

    let completed = 0;

    for (let i = 0; i < selected.length; i++) {
      if (abortControllerRef.current) break;

      const currentPkg = selected[i];
      const taskNum = i + 1;
      const total = selected.length;

      setUpdates((prev) =>
        prev.map((u) => (u.id === currentPkg.id ? { ...u, status: 'Updating' } : u))
      );

      setCurrentTaskText(`Current task: ${taskNum} of ${total} - ${currentPkg.name}`);
      setStatusText(`Updating ${taskNum} of ${total}: ${currentPkg.name} (${currentPkg.available})...`);
      addLog(`[${taskNum}/${total}] Upgrading ${currentPkg.name} (${currentPkg.version} -> ${currentPkg.available})...`, 'INFO');

      const simLogs = generateSimulationLogs(currentPkg, 'upgrade');
      await new Promise((resolve) => setTimeout(resolve, options.simulationDelayMs));

      if (abortControllerRef.current) break;

      completed++;
      setCompletedOperations(completed);
      setUpdates((prev) =>
        prev.map((u) => (u.id === currentPkg.id ? { ...u, status: 'Done', version: u.available } : u))
      );
      addLog(`[SUCCESS] ${currentPkg.name} upgraded successfully to ${currentPkg.available}.`, 'SUCCESS', simLogs);
    }

    setIsBusy(false);
    if (!abortControllerRef.current) {
      setCurrentTaskText('Current task: done');
      setStatusText(`All updates finished successfully.`);
      addLog(`Batch update completed: ${completed} packages updated.`, 'SUCCESS');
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
      />
    </div>
  );
}

export default App;
