import React from 'react';
import { UpdatePackageItem } from '../types';
import { RefreshCw, ArrowUpRight, CheckCircle2, Pin, PinOff } from 'lucide-react';

interface UpdatesTabProps {
  updates: UpdatePackageItem[];
  isScanning: boolean;
  onScanUpdates: () => void;
  onToggleUpdate: (id: string) => void;
  pinnedIds?: string[];
  onTogglePin?: (id: string) => void;
  isBusy: boolean;
}

export const UpdatesTab: React.FC<UpdatesTabProps> = ({
  updates,
  isScanning,
  onScanUpdates,
  onToggleUpdate,
  pinnedIds = [],
  onTogglePin,
  isBusy,
}) => {
  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'Updating':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            Updating...
          </span>
        );
      case 'Done':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Done
          </span>
        );
      case 'Queued':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-sky-500/20 text-sky-300 border border-sky-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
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
            Ready
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-xl">
      {/* Updates Info Header */}
      <div className="p-3.5 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <p className="text-xs text-slate-300">
            {isScanning
              ? 'Scanning installed packages for updates via winget upgrade...'
              : updates.length === 0
              ? 'Click Scan Updates to ask winget what installed apps have updates available.'
              : `${updates.length} update(s) available. Select packages, then click Start Update.`}
          </p>
        </div>

        <button
          onClick={onScanUpdates}
          disabled={isBusy || isScanning}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-sky-300 text-xs font-medium rounded-lg border border-slate-700 transition shadow-sm cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin text-sky-400' : ''}`} />
          <span>{isScanning ? 'Scanning...' : 'Scan Updates'}</span>
        </button>
      </div>

      {/* Updates ListView */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-950/80 sticky top-0 z-10 text-slate-400 font-semibold border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-3 w-10 text-center">
                <span className="text-[10px] uppercase font-mono text-slate-500">Sel</span>
              </th>
              <th className="py-2.5 px-3 font-medium">Package</th>
              <th className="py-2.5 px-3 font-medium">Package ID</th>
              <th className="py-2.5 px-3 font-medium w-28">Installed</th>
              <th className="py-2.5 px-3 font-medium w-28">Available</th>
              <th className="py-2.5 px-3 font-medium w-24">Source</th>
              <th className="py-2.5 px-3 font-medium w-28">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
            {updates.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-16 text-slate-500 font-sans text-xs">
                  {isScanning ? (
                    <div className="flex flex-col items-center justify-center gap-3">
                      <RefreshCw className="w-6 h-6 text-sky-400 animate-spin" />
                      <span>Checking winget repositories for available software updates...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2">
                      <CheckCircle2 className="w-8 h-8 text-slate-600" />
                      <p className="text-slate-400 font-medium">No updates found yet</p>
                      <p className="text-slate-500 text-[11px]">
                        Click &quot;Scan Updates&quot; below or above to query installed application versions.
                      </p>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              updates.map((pkg) => (
                <tr
                  key={pkg.id}
                  onClick={() => !isBusy && onToggleUpdate(pkg.id)}
                  className={`hover:bg-slate-800/40 transition cursor-pointer select-none ${
                    pkg.checked ? 'bg-sky-950/15' : ''
                  }`}
                >
                  <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={!!pkg.checked}
                      onChange={() => onToggleUpdate(pkg.id)}
                      disabled={isBusy}
                      className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-sky-600 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-sky-600"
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
                  <td className="py-2.5 px-3 font-mono">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-[11px] font-semibold">
                      <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                      {pkg.available}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                      {pkg.source}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    {pinnedIds.includes(pkg.id) ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        <Pin className="w-3 h-3" />
                        Pinned
                      </span>
                    ) : (
                      getStatusBadge(pkg.status)
                    )}
                  </td>
                  {onTogglePin && (
                    <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onTogglePin(pkg.id)}
                        title={pinnedIds.includes(pkg.id) ? 'Unpin package (allow upgrades)' : 'Pin package (exclude from upgrades)'}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-sans font-medium border transition cursor-pointer disabled:opacity-40 ${
                          pinnedIds.includes(pkg.id)
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                            : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {pinnedIds.includes(pkg.id) ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                        <span>{pinnedIds.includes(pkg.id) ? 'Unpin' : 'Pin'}</span>
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
