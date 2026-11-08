import React from 'react';
import { Play, RefreshCw, CheckSquare, Square, XCircle, RotateCcw, Trash2 } from 'lucide-react';
import { PieChart, Pie, Cell } from 'recharts';

interface ProgressSectionProps {
  completedCount: number;
  totalCount: number;
  currentTaskText: string;
  isTaskActive: boolean;
  statusText: string;
  activeTab: 'install' | 'updates' | 'uninstall';
  isBusy: boolean;
  onStartInstall: () => void;
  onScanUpdates: () => void;
  onStartUpdates: () => void;
  onStartUninstall?: () => void;
  onScanInstalled?: () => void;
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
  onStartUninstall,
  onScanInstalled,
  onSelectAll,
  onClearAll,
  onCancel,
  onReset,
}) => {
  const overallPercent = totalCount > 0 ? Math.min(100, Math.round((completedCount / totalCount) * 100)) : 0;
  const isComplete = totalCount > 0 && completedCount === totalCount;

  const chartData = [
    { name: 'Completed', value: overallPercent },
    { name: 'Remaining', value: Math.max(0, 100 - overallPercent) },
  ];

  const activeColor = isComplete ? '#10b981' : activeTab === 'uninstall' ? '#f43f5e' : '#38bdf8';

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-col gap-3.5">
      {/* Progress Metrics Row: Circular Recharts Gauge + Dual Linear Bars */}
      <div className="flex items-center gap-4">
        {/* Small, Clean Recharts Circular Progress Bar */}
        <div
          className="relative w-16 h-16 shrink-0 flex items-center justify-center bg-slate-950/70 rounded-xl border border-slate-800/80 shadow-inner"
          title={`Completed: ${completedCount} of ${totalCount} (${overallPercent}%)`}
        >
          <PieChart width={60} height={60}>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={20}
              outerRadius={26}
              startAngle={90}
              endAngle={-270}
              dataKey="value"
              stroke="none"
              isAnimationActive={true}
              animationDuration={300}
            >
              <Cell fill={activeColor} />
              <Cell fill="#1e293b" />
            </Pie>
          </PieChart>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span
              className={`text-[11px] font-mono font-bold leading-none ${
                isComplete ? 'text-emerald-400' : activeTab === 'uninstall' ? 'text-rose-400' : 'text-sky-400'
              }`}
            >
              {overallPercent}%
            </span>
            <span className="text-[8px] uppercase tracking-wider text-slate-500 mt-0.5">
              {completedCount}/{totalCount}
            </span>
          </div>
        </div>

        {/* Linear Progress Bars */}
        <div className="flex-1 flex flex-col gap-2.5 min-w-0">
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
                className={`h-full rounded-full transition-all duration-300 ease-out shadow-sm ${
                  activeTab === 'uninstall'
                    ? 'bg-gradient-to-r from-rose-600 to-amber-500 shadow-rose-500/50'
                    : 'bg-gradient-to-r from-blue-600 to-sky-500 shadow-blue-500/50'
                }`}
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
                <div className={`h-full rounded-full animate-win-marquee ${activeTab === 'uninstall' ? 'bg-rose-500' : 'bg-sky-500'}`} />
              ) : (
                <div
                  className={`h-full rounded-full ${
                    completedCount === totalCount && totalCount > 0 ? 'bg-emerald-500 w-full' : 'bg-transparent w-0'
                  }`}
                />
              )}
            </div>
          </div>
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

      {/* Buttons Bar mirroring WinForms Bottom Controls with Keyboard Shortcut Hints */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'install' ? (
            <button
              onClick={onStartInstall}
              disabled={isBusy}
              title="Start batch installation (Ctrl+S)"
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-md shadow-blue-600/25 transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start Install</span>
              <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-blue-700/80 text-blue-100 rounded border border-blue-400/30">
                Ctrl+S
              </kbd>
            </button>
          ) : activeTab === 'updates' ? (
            <button
              onClick={onStartUpdates}
              disabled={isBusy}
              title="Start batch update (Ctrl+S)"
              className="flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-md shadow-sky-600/25 transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start Update</span>
              <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-sky-700/80 text-sky-100 rounded border border-sky-400/30">
                Ctrl+S
              </kbd>
            </button>
          ) : (
            <button
              onClick={onStartUninstall}
              disabled={isBusy}
              title="Start batch uninstallation (Ctrl+S)"
              className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-md shadow-rose-600/30 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Start Uninstall</span>
              <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-rose-700/80 text-rose-100 rounded border border-rose-400/30">
                Ctrl+S
              </kbd>
            </button>
          )}

          <button
            onClick={activeTab === 'uninstall' ? (onScanInstalled || onScanUpdates) : onScanUpdates}
            disabled={isBusy}
            title={activeTab === 'uninstall' ? "Scan installed software on system (Ctrl+F)" : "Scan system for available updates (Ctrl+F)"}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${activeTab === 'uninstall' ? 'text-rose-400' : 'text-sky-400'}`} />
            <span>{activeTab === 'uninstall' ? 'Scan Installed' : 'Scan Updates'}</span>
            <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-slate-900 text-slate-400 rounded border border-slate-700">
              Ctrl+F
            </kbd>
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
            title="Reset queue and status indicators (Ctrl+R)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Status</span>
            <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-slate-900 text-slate-400 rounded border border-slate-700">
              Ctrl+R
            </kbd>
          </button>
        </div>
      </div>
    </div>
  );
};
