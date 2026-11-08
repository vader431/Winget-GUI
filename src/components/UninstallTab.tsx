import React, { useState, useMemo } from 'react';
import { InstalledPackageItem } from '../types';
import { RefreshCw, Trash2, Search, X, CheckCircle2, AlertTriangle } from 'lucide-react';

interface UninstallTabProps {
  installedPackages: InstalledPackageItem[];
  isScanning: boolean;
  onScanInstalled: () => void;
  onToggleInstalled: (id: string) => void;
  onUninstallSingle: (pkg: InstalledPackageItem) => void;
  isBusy: boolean;
}

export const UninstallTab: React.FC<UninstallTabProps> = ({
  installedPackages,
  isScanning,
  onScanInstalled,
  onToggleInstalled,
  onUninstallSingle,
  isBusy,
}) => {
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'winget' | 'msstore'>('all');
  const [confirmUninstallPkg, setConfirmUninstallPkg] = useState<InstalledPackageItem | null>(null);

  const filteredPackages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return installedPackages.filter((pkg) => {
      const matchesSearch =
        !q ||
        pkg.name.toLowerCase().includes(q) ||
        pkg.id.toLowerCase().includes(q);

      const matchesSource =
        sourceFilter === 'all' ||
        (sourceFilter === 'msstore' ? pkg.source === 'msstore' : pkg.source !== 'msstore');

      return matchesSearch && matchesSource;
    });
  }, [installedPackages, search, sourceFilter]);

  const selectedCount = useMemo(() => {
    return installedPackages.filter((p) => p.checked).length;
  }, [installedPackages]);

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'Uninstalling':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            Uninstalling...
          </span>
        );
      case 'Done':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Uninstalled
          </span>
        );
      case 'Queued':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-500/20 text-rose-300 border border-rose-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
            Queued
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-500/20 text-rose-300 border border-rose-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
            Failed
          </span>
        );
      case 'Skipped':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-normal text-slate-500 bg-slate-800/60">
            Skipped
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-normal text-slate-400 bg-slate-800">
            Installed
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-xl">
      {/* Top Controls Toolbar */}
      <div className="p-3.5 border-b border-slate-800 bg-slate-900/80 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-lg">
          <label htmlFor="uninstall-search-input" className="sr-only">
            Filter installed applications
          </label>
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="uninstall-search-input"
            type="text"
            placeholder="Search installed applications (e.g. Chrome, Discord, Steam)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            disabled={isBusy}
            className="w-full bg-slate-950/80 text-slate-100 text-xs rounded-lg pl-9 pr-20 py-2 border border-slate-700 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 placeholder-slate-500 transition shadow-inner"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                disabled={isBusy}
                className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
                title="Clear filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700/60">
              {filteredPackages.length}/{installedPackages.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onScanInstalled}
            disabled={isBusy || isScanning}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition shadow-sm cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-rose-400 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'Scanning...' : 'Scan Installed'}</span>
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="px-3.5 py-2 border-b border-slate-800/80 bg-slate-950/40 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs">
          <button
            onClick={() => setSourceFilter('all')}
            className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
              sourceFilter === 'all'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            All Sources ({installedPackages.length})
          </button>
          <button
            onClick={() => setSourceFilter('winget')}
            className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
              sourceFilter === 'winget'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            Winget Repository
          </button>
          <button
            onClick={() => setSourceFilter('msstore')}
            className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
              sourceFilter === 'msstore'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            Microsoft Store
          </button>
        </div>

        {selectedCount > 0 && (
          <span className="text-[11px] font-mono text-rose-300">
            <strong>{selectedCount}</strong> marked for uninstall
          </span>
        )}
      </div>

      {/* Installed Packages Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-950/80 sticky top-0 z-10 text-slate-400 font-semibold border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-3 w-10 text-center">
                <span className="text-[10px] uppercase font-mono text-slate-500">Sel</span>
              </th>
              <th className="py-2.5 px-3 font-medium">Application</th>
              <th className="py-2.5 px-3 font-medium">Package ID</th>
              <th className="py-2.5 px-3 font-medium w-28">Version</th>
              <th className="py-2.5 px-3 font-medium w-24">Source</th>
              <th className="py-2.5 px-3 font-medium w-28">Status</th>
              <th className="py-2.5 px-3 font-medium w-24 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
            {installedPackages.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-16 text-slate-500 font-sans text-xs">
                  {isScanning ? (
                    <div className="flex flex-col items-center justify-center gap-3">
                      <RefreshCw className="w-6 h-6 text-rose-400 animate-spin" />
                      <span>Scanning Windows PC for installed software via winget list...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Trash2 className="w-8 h-8 text-slate-600" />
                      <p className="text-slate-400 font-medium">No installed software scanned yet</p>
                      <p className="text-slate-500 text-[11px]">
                        Click &quot;Scan Installed&quot; to discover applications on your computer.
                      </p>
                      <button
                        onClick={onScanInstalled}
                        className="mt-2 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition font-sans text-xs font-semibold cursor-pointer"
                      >
                        Scan Installed Software
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ) : filteredPackages.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-slate-500 font-sans text-xs">
                  No installed applications match &quot;{search}&quot;.
                </td>
              </tr>
            ) : (
              filteredPackages.map((pkg) => (
                <tr
                  key={pkg.id}
                  onClick={() => !isBusy && onToggleInstalled(pkg.id)}
                  className={`hover:bg-slate-800/40 transition cursor-pointer select-none ${
                    pkg.checked ? 'bg-rose-950/20' : ''
                  }`}
                >
                  <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={!!pkg.checked}
                      onChange={() => onToggleInstalled(pkg.id)}
                      disabled={isBusy}
                      className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-rose-600 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-rose-600"
                    />
                  </td>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-100">
                    {pkg.name}
                  </td>
                  <td className="py-2.5 px-3 text-slate-400 text-[11px] select-all">
                    {pkg.id}
                  </td>
                  <td className="py-2.5 px-3 text-slate-400 font-mono">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[11px]">
                      {pkg.version}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        pkg.source === 'msstore'
                          ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {pkg.source}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    {getStatusBadge(pkg.status)}
                  </td>
                  <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setConfirmUninstallPkg(pkg)}
                      disabled={isBusy || pkg.status === 'Uninstalling'}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-sans font-medium text-rose-400 hover:text-white bg-rose-950/40 hover:bg-rose-600 rounded border border-rose-800/50 hover:border-rose-500 transition cursor-pointer disabled:opacity-40"
                      title={`Uninstall ${pkg.name} from Windows`}
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Uninstall</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Uninstall Confirmation Modal */}
      {confirmUninstallPkg && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-100">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-400 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-semibold text-white">
                  Uninstall Application?
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Are you sure you want to uninstall <strong className="text-white font-medium">{confirmUninstallPkg.name}</strong> (<code className="text-rose-300 font-mono text-[11px]">{confirmUninstallPkg.id}</code>) from this PC?
                </p>
                <p className="text-[11px] text-slate-400 mt-2">
                  This will execute <code className="text-slate-300 font-mono bg-slate-950 px-1 py-0.5 rounded">winget uninstall --id &quot;{confirmUninstallPkg.id}&quot;</code>.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-6 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmUninstallPkg(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmUninstallPkg;
                  setConfirmUninstallPkg(null);
                  onUninstallSingle(target);
                }}
                className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg shadow-md shadow-rose-600/30 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Uninstall</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
