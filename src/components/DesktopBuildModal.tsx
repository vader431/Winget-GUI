import React, { useState } from 'react';
import { X, Laptop, Terminal, Check, Copy, ExternalLink, ShieldCheck, Cpu } from 'lucide-react';
import { SystemStatus } from '../types';

interface DesktopBuildModalProps {
  isOpen: boolean;
  onClose: () => void;
  systemStatus: SystemStatus | null;
}

export const DesktopBuildModal: React.FC<DesktopBuildModalProps> = ({
  isOpen,
  onClose,
  systemStatus,
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const isTauri = Boolean(systemStatus?.isTauri);

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-950 border border-indigo-500/30 shadow-md flex items-center justify-center shrink-0">
              <img
                src="/app-icon.svg"
                alt="Winget Package Manager Icon"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-white">Tauri Desktop Application</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Tauri v2
                </span>
              </div>
              <p className="text-xs text-slate-400">Build native lightweight Windows executable (.exe / .msi)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1 pr-1">
          {/* Current Runtime Status */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Cpu className="w-4 h-4 text-sky-400" />
              <div>
                <p className="text-xs font-semibold text-white">Current Runtime Mode</p>
                <p className="text-[11px] text-slate-400">
                  {isTauri ? 'Native Desktop Window (Tauri IPC)' : 'Full-Stack Web Preview (Port 3000)'}
                </p>
              </div>
            </div>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${
                isTauri
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
              }`}
            >
              {isTauri ? 'Tauri Native' : 'Web + Express'}
            </span>
          </div>

          {/* Quick Steps Guide */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              How to Build Windows Standalone App
            </h4>

            {/* Step 1 */}
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-sky-300">1. Clone / Open project in Windows</span>
                <span className="text-[10px] text-slate-500">Prerequisite: Node.js 18+ & Rust</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                If you do not have Rust installed on your Windows machine, install it via{' '}
                <code className="text-slate-300 bg-slate-800/80 px-1 py-0.5 rounded">winget install Rustlang.Rustup</code>.
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-sky-300">2. Launch in Desktop Dev Mode</span>
                <button
                  type="button"
                  onClick={() => handleCopy('npm run tauri:dev', 1)}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition cursor-pointer"
                >
                  {copiedIndex === 1 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedIndex === 1 ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
              <pre className="bg-slate-900 border border-slate-800 p-2 rounded-lg text-xs font-mono text-emerald-400 overflow-x-auto">
                npm run tauri:dev
              </pre>
            </div>

            {/* Step 3 */}
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-sky-300">3. Compile Production .exe / .msi</span>
                <button
                  type="button"
                  onClick={() => handleCopy('npm run tauri:build', 2)}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition cursor-pointer"
                >
                  {copiedIndex === 2 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedIndex === 2 ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
              <pre className="bg-slate-900 border border-slate-800 p-2 rounded-lg text-xs font-mono text-emerald-400 overflow-x-auto">
                npm run tauri:build
              </pre>
              <p className="text-[11px] text-slate-400">
                The compiled standalone installer will be placed in{' '}
                <code className="text-slate-300">src-tauri/target/release/bundle/msi/</code>.
              </p>
            </div>
          </div>

          {/* Features of Tauri Build */}
          <div className="p-3 rounded-xl bg-indigo-950/20 border border-indigo-800/30 space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 text-indigo-300 font-semibold">
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              <span>Native Desktop Benefits:</span>
            </div>
            <ul className="text-[11px] text-slate-300 list-disc list-inside space-y-1">
              <li>Direct native Rust execution of <code className="text-sky-300">winget</code> CLI commands without web server dependency.</li>
              <li>Native Windows notifications, zero console window popup flickering, and minimal RAM footprint (&lt; 40 MB).</li>
              <li>Includes auto-process termination to resolve MSI locks like Epic Games Launcher (<code className="text-rose-300">0x8A150049</code>).</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
