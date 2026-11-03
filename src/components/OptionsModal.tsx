import React from 'react';
import { InstallOptions, SystemStatus } from '../types';
import { Settings, X, ShieldCheck, Terminal, Server, CheckCircle2, AlertTriangle, Zap, HelpCircle } from 'lucide-react';

interface OptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  options: InstallOptions;
  setOptions: React.Dispatch<React.SetStateAction<InstallOptions>>;
  systemStatus: SystemStatus | null;
  onRestoreDefaultCatalog?: () => void;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({
  isOpen,
  onClose,
  options,
  setOptions,
  systemStatus,
  onRestoreDefaultCatalog,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Live System Settings & Flags</h3>
              <p className="text-xs text-slate-400">Configure winget CLI parameters and resolve installation errors</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1 pr-1">
          {/* System Diagnostics Info */}
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-sky-400" />
                Host Platform:
              </span>
              <span className="font-mono text-slate-200 capitalize">
                {systemStatus?.platform || 'Detecting...'}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Winget Package Manager:</span>
              {systemStatus?.wingetAvailable ? (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-mono text-[11px] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Active {systemStatus.wingetVersion ? `(${systemStatus.wingetVersion})` : ''}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-400 font-mono text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Not in PATH on current host
                </span>
              )}
            </div>
          </div>

          {/* Options list */}
          <div className="space-y-3">
            {/* Force Flag Switch */}
            <div className="flex items-start justify-between gap-4 p-3 rounded-xl bg-blue-950/20 border border-blue-800/40">
              <div>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-semibold text-blue-200">Force Execution (--force)</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300 font-semibold">Recommended</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                  Forces winget to override locked portable packages (fixes <code className="text-sky-300">yt-dlp.FFmpeg 2316632151</code>), overwrite existing links, and bypass hash check issues.
                </p>
              </div>
              <input
                type="checkbox"
                checked={options.force}
                onChange={(e) => setOptions((prev) => ({ ...prev, force: e.target.checked }))}
                className="w-4 h-4 rounded mt-0.5 border-slate-700 bg-slate-900 text-blue-600 focus:ring-0 cursor-pointer accent-blue-600"
              />
            </div>

            {/* Include Unknown */}
            <div className="flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div>
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-sky-400" />
                  <span className="text-xs font-semibold text-slate-200">Include Unknown Versions (--include-unknown)</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Enables upgrading packages whose current local version metadata is undetermined (e.g. self-updating apps like Epic Games).
                </p>
              </div>
              <input
                type="checkbox"
                checked={options.includeUnknown}
                onChange={(e) => setOptions((prev) => ({ ...prev, includeUnknown: e.target.checked }))}
                className="w-4 h-4 rounded mt-0.5 border-slate-700 bg-slate-900 text-blue-600 focus:ring-0 cursor-pointer accent-blue-600"
              />
            </div>

            {/* Silent Switch */}
            <div className="flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div>
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-sky-400" />
                  <span className="text-xs font-semibold text-slate-200">Silent Unattended Mode (--silent)</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Suppresses installation wizard dialogs for silent background installs.
                </p>
              </div>
              <input
                type="checkbox"
                checked={options.silent}
                onChange={(e) => setOptions((prev) => ({ ...prev, silent: e.target.checked }))}
                className="w-4 h-4 rounded mt-0.5 border-slate-700 bg-slate-900 text-blue-600 focus:ring-0 cursor-pointer accent-blue-600"
              />
            </div>

            {/* Accept Agreements */}
            <div className="flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-slate-200">Auto-Accept Package & Source Agreements</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Passes <code className="text-sky-300">--accept-package-agreements --accept-source-agreements</code> to avoid interactive CLI license prompts.
                </p>
              </div>
              <input
                type="checkbox"
                checked={options.acceptAgreements}
                onChange={(e) => setOptions((prev) => ({ ...prev, acceptAgreements: e.target.checked }))}
                className="w-4 h-4 rounded mt-0.5 border-slate-700 bg-slate-900 text-blue-600 focus:ring-0 cursor-pointer accent-blue-600"
              />
            </div>
            {/* Auto-Close Conflicting Processes Switch */}
            <div className="flex items-start justify-between gap-4 p-3 rounded-xl bg-purple-950/20 border border-purple-800/40">
              <div>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-semibold text-purple-200">Auto-Close Conflicting Apps</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 font-semibold">Fixes 2316632137</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                  Automatically terminates background processes (e.g. <code className="text-purple-300">EpicGamesLauncher.exe</code> or <code className="text-purple-300">ffmpeg.exe</code>) prior to upgrading to prevent MSI installer file lock errors.
                </p>
              </div>
              <input
                type="checkbox"
                checked={options.closeConflictingProcesses}
                onChange={(e) => setOptions((prev) => ({ ...prev, closeConflictingProcesses: e.target.checked }))}
                className="w-4 h-4 rounded mt-0.5 border-slate-700 bg-slate-900 text-purple-600 focus:ring-0 cursor-pointer accent-purple-600"
              />
            </div>

            {/* Custom Installer Override Arguments */}
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-sky-400" />
                <span className="text-xs font-semibold text-slate-200">Custom Installer Override (--override)</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Optional custom flags passed directly to underlying installer (e.g. <code className="text-sky-300">/qn /norestart</code> or <code className="text-sky-300">ALLUSERS=1</code>).
              </p>
              <input
                type="text"
                value={options.overrideArgs || ''}
                placeholder="e.g. /qn /norestart"
                onChange={(e) => setOptions((prev) => ({ ...prev, overrideArgs: e.target.value }))}
                className="w-full text-xs bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500 placeholder:text-slate-600 font-mono"
              />
            </div>
          </div>

          {/* Quick Troubleshooting Guide */}
          <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 text-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-300 font-semibold">
              <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>Fixing Common Winget Exit Codes:</span>
            </div>
            <ul className="space-y-1.5 text-[11px] text-slate-400">
              <li className="leading-relaxed">
                <strong className="text-rose-300 font-mono">2316632137 (0x8A150049):</strong> Epic Games Launcher MSI failed. The launcher is running in your Windows tray/background. Keep "Auto-Close Conflicting Apps" enabled above, or terminate <code className="text-slate-200">EpicGamesLauncher.exe</code> in Task Manager before upgrading.
              </li>
              <li className="leading-relaxed">
                <strong className="text-rose-300 font-mono">2316632151 (0x8A150057):</strong> yt-dlp.FFmpeg portable uninstall conflict. Enable <strong className="text-white">--force</strong> above to overwrite old portable package links.
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between shrink-0">
          {onRestoreDefaultCatalog ? (
            <button
              type="button"
              onClick={() => {
                onRestoreDefaultCatalog();
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-amber-300 hover:bg-slate-800 transition cursor-pointer"
            >
              Reset Catalog to Defaults
            </button>
          ) : <div />}

          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
          >
            Save & Apply Settings
          </button>
        </div>
      </div>
    </div>
  );
};
