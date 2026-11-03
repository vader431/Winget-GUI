import React from 'react';
import { InstallOptions } from '../types';
import { Settings, X, ShieldCheck, Terminal, Cpu, Clock } from 'lucide-react';

interface OptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  options: InstallOptions;
  setOptions: React.Dispatch<React.SetStateAction<InstallOptions>>;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({
  isOpen,
  onClose,
  options,
  setOptions,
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
              <h3 className="text-base font-semibold text-white">Installer Options</h3>
              <p className="text-xs text-slate-400">Configure winget command switches and simulation parameters</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options list */}
        <div className="py-4 space-y-4">
          {/* Silent Switch */}
          <div className="flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div>
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-sky-400" />
                <span className="text-xs font-semibold text-slate-200">Silent Installation (--silent)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Suppresses GUI setup wizards for applications that support unattended installs.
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
                Passes <code className="text-sky-300">--accept-package-agreements</code> and <code className="text-sky-300">--accept-source-agreements</code> to avoid interactive prompts.
              </p>
            </div>
            <input
              type="checkbox"
              checked={options.acceptAgreements}
              onChange={(e) => setOptions((prev) => ({ ...prev, acceptAgreements: e.target.checked }))}
              className="w-4 h-4 rounded mt-0.5 border-slate-700 bg-slate-900 text-blue-600 focus:ring-0 cursor-pointer accent-blue-600"
            />
          </div>

          {/* Dry Run Simulation */}
          <div className="flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div>
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-semibold text-slate-200">Simulation / Dry-Run Mode</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Simulates execution progress, validation steps, and log generation in the browser.
              </p>
            </div>
            <input
              type="checkbox"
              checked={options.dryRun}
              onChange={(e) => setOptions((prev) => ({ ...prev, dryRun: e.target.checked }))}
              className="w-4 h-4 rounded mt-0.5 border-slate-700 bg-slate-900 text-blue-600 focus:ring-0 cursor-pointer accent-blue-600"
            />
          </div>

          {/* Simulation Delay */}
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-semibold text-slate-200">Simulation Speed</span>
              </div>
              <span className="text-xs font-mono text-slate-300">{options.simulationDelayMs} ms/task</span>
            </div>
            <input
              type="range"
              min={200}
              max={2500}
              step={100}
              value={options.simulationDelayMs}
              onChange={(e) => setOptions((prev) => ({ ...prev, simulationDelayMs: Number(e.target.value) }))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>Fast (200ms)</span>
              <span>Realistic (1500ms)</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-lg transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
