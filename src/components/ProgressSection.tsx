import React from 'react';
import { Play, RefreshCw, CheckSquare, Square, XCircle, RotateCcw } from 'lucide-react';

interface ProgressSectionProps {
  completedCount: number;
  totalCount: number;
  currentTaskText: string;
  isTaskActive: boolean;
  statusText: string;
  activeTab: 'install' | 'updates';
  isBusy: boolean;
  onStartInstall: () => void;
  onScanUpdates: () => void;
  onStartUpdates: () => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onCancel: () => void;
  onReset: () => void;
}

export const ProgressSection: React.FC<ProgressSectionProps> = ({
  completedCount,
  totalCount,
  currentTaskText,
  isTaskActive,
  statusText,
  activeTab,
  isBusy,
  onStartInstall,
  onScanUpdates,
  onStartUpdates,
  onSelectAll,
  onClearAll,
  onCancel,
  onReset,
}) => {
  const overallPercent = totalCount > 0 ? Math.min(100, Math.round((completedCount / totalCount) * 100)) : 0;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-col gap-3.5">
      {/* Overall Progress */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-slate-300 font-medium">
          <span>
            Overall progress: {completedCount} of {totalCount} ({overallPercent}%)
          </span>
          <span className="font-mono text-slate-400">{overallPercent}%</span>
        </div>
        <div className="w-full bg-slate-950 rounded-full h-3 p-0.5 border border-slate-800 overflow-hidden">
          <div
            className="bg-gradient-to-r from-blue-600 to-sky-500 h-full rounded-full transition-all duration-300 ease-out shadow-sm shadow-blue-500/50"
            style={{ width: `${overallPercent}%` }}
          />
        </div>
      </div>

      {/* Current Task Progress */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-slate-400">
          <span className="truncate">{currentTaskText}</span>
          {isTaskActive && (
            <span className="text-[10px] uppercase tracking-wider text-sky-400 font-bold animate-pulse">
              Active
            </span>
          )}
        </div>
        <div className="w-full bg-slate-950 rounded-full h-2.5 p-0.5 border border-slate-800 overflow-hidden">
          {isTaskActive ? (
            <div className="h-full rounded-full bg-sky-500 animate-win-marquee" />
          ) : (
            <div
              className={`h-full rounded-full ${
                completedCount === totalCount && totalCount > 0 ? 'bg-emerald-500 w-full' : 'bg-transparent w-0'
              }`}
            />
          )}
        </div>
      </div>

      {/* Status Line */}
      <div className="flex items-center justify-between text-xs py-1 px-3 bg-slate-950/70 rounded-lg border border-slate-800/80">
        <div className="flex items-center gap-2 text-slate-300 font-mono text-[11px]">
          <span className={`w-2 h-2 rounded-full ${isBusy ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`} />
          <span className="font-sans font-medium text-slate-200">{statusText}</span>
        </div>

        {isBusy && (
          <button
            onClick={onCancel}
            className="flex items-center gap-1 text-[11px] font-medium text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancel Task</span>
          </button>
        )}
      </div>

      {/* Buttons Bar mirroring WinForms Bottom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'install' ? (
            <button
              onClick={onStartInstall}
              disabled={isBusy}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-md shadow-blue-600/25 transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start Install</span>
            </button>
          ) : (
            <button
              onClick={onStartUpdates}
              disabled={isBusy}
              className="flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-md shadow-sky-600/25 transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start Update</span>
            </button>
          )}

          <button
            onClick={onScanUpdates}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
            <span>Scan Updates</span>
          </button>

          <button
            onClick={onSelectAll}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition cursor-pointer"
          >
            <CheckSquare className="w-3.5 h-3.5 text-slate-400" />
            <span>Select All</span>
          </button>

          <button
            onClick={onClearAll}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 text-slate-400" />
            <span>Clear</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onReset}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800/80 hover:bg-slate-700 disabled:opacity-50 text-slate-400 hover:text-slate-200 text-xs font-medium rounded-lg border border-slate-700/80 transition cursor-pointer"
            title="Reset queue and status indicators"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Status</span>
          </button>
        </div>
      </div>
    </div>
  );
};
