import React, { useState } from 'react';
import { PackageItem, InstallOptions } from '../types';
import {
  generatePowerShellScript,
  generatePowerShellUninstallScript,
  generateWingetDscYaml,
  getWingetInstallCommand,
  getWingetUninstallCommand,
} from '../utils/winget';
import { Copy, Download, X, Check, Terminal, FileCode, Trash2, FileSpreadsheet } from 'lucide-react';

interface ScriptPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPackages: PackageItem[];
  options: InstallOptions;
}

export const ScriptPreviewModal: React.FC<ScriptPreviewModalProps> = ({
  isOpen,
  onClose,
  selectedPackages,
  options,
}) => {
  const [tab, setTab] = useState<'script' | 'cli' | 'uninstall' | 'dsc'>('script');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const scriptContent = generatePowerShellScript(selectedPackages, options);
  const cliContent = selectedPackages
    .map((p) => getWingetInstallCommand(p, options))
    .join('\n');
  const uninstallContent = generatePowerShellUninstallScript(selectedPackages, options);
  const dscContent = generateWingetDscYaml(selectedPackages);

  const activeContent =
    tab === 'script'
      ? scriptContent
      : tab === 'cli'
      ? cliContent
      : tab === 'dsc'
      ? dscContent
      : uninstallContent;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleDownload = () => {
    const filename =
      tab === 'script'
        ? 'Winget-Install-Packages.ps1'
        : tab === 'uninstall'
        ? 'Winget-Uninstall-Packages.ps1'
        : tab === 'dsc'
        ? 'configuration.winget'
        : 'winget-commands.bat';
    const blob = new Blob([activeContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full flex flex-col max-h-[85vh] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Generated Winget Script & CLI</h3>
              <p className="text-xs text-slate-400">
                Ready to run on any Windows machine via PowerShell or Windows Terminal.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switchers */}
        <div className="px-6 pt-3 bg-slate-950/40 border-b border-slate-800 flex items-center gap-2">
          <button
            onClick={() => setTab('script')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition cursor-pointer ${
              tab === 'script'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Install Script (.ps1)</span>
          </button>
          <button
            onClick={() => setTab('uninstall')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition cursor-pointer ${
              tab === 'uninstall'
                ? 'border-rose-500 text-rose-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>Uninstall Script (.ps1)</span>
          </button>
          <button
            onClick={() => setTab('cli')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition cursor-pointer ${
              tab === 'cli'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Raw Winget Commands ({selectedPackages.length})</span>
          </button>
          <button
            onClick={() => setTab('dsc')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition cursor-pointer ${
              tab === 'dsc'
                ? 'border-teal-500 text-teal-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-teal-400" />
            <span>WinGet DSC (.winget)</span>
          </button>
        </div>

        {/* Code Content */}
        <div className="p-6 overflow-auto flex-1 bg-slate-950 font-mono text-xs text-slate-300 leading-relaxed select-text">
          <pre className="whitespace-pre-wrap">{activeContent}</pre>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Selected: <strong className="text-white">{selectedPackages.length}</strong> package(s)
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Code'}</span>
            </button>

            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white shadow-sm transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download File</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
