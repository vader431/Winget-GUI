import React from 'react';
import { InstallOptions, SystemStatus } from '../types';
import { Settings, X, ShieldCheck, Terminal, Server, CheckCircle2, AlertTriangle } from 'lucide-react';

interface OptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  options: InstallOptions;
  setOptions: React.Dispatch<React.SetStateAction<InstallOptions>>;
  systemStatus: SystemStatus | null;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({
  isOpen,
  onClose,
  options,
  setOptions,
  systemStatus,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Live System Settings</h3>
              <p className="text-xs text-slate-400">Configure real Windows Package Manager CLI switches and host environment</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* System Diagnostics Info */}
        <div className="my-4 p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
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
                Installed {systemStatus.wingetVersion ? `(${systemStatus.wingetVersion})` : ''}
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
        <div className="py-2 space-y-3.5">
          {/* Silent Switch */}
          <div className="flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div>
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-sky-400" />
                <span className="text-xs font-semibold text-slate-200">Silent Installation (--silent)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Passes <code className="text-sky-300">--silent</code> directly to winget for unattended background execution.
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
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-lg transition"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};
