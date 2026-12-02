import { Download, Upload, Settings, FileCode, CheckCircle2, Laptop, ShieldCheck, ShieldAlert, Sun, Moon, Monitor } from 'lucide-react';
import { SystemStatus } from '../types';
import { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  onOpenSettings: () => void;
  onOpenScriptPreview: () => void;
  onOpenDesktopBuild: () => void;
  onExportJson: () => void;
  onImportJson: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onElevate?: () => void;
  theme?: ThemeMode;
  onCycleTheme?: () => void;
  packageCount: number;
  selectedCount: number;
  systemStatus: SystemStatus | null;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSettings,
  onOpenScriptPreview,
  onOpenDesktopBuild,
  onExportJson,
  onImportJson,
  onElevate,
  theme = 'dark',
  onCycleTheme,
  packageCount,
  selectedCount,
  systemStatus,
}) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md sticky top-0 z-20 px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-slate-950/80 border border-sky-500/30 shadow-lg shadow-blue-500/20 flex items-center justify-center shrink-0 group p-0.5">
            <img
              src="/app-icon.png"
              alt="Winget Package Manager Icon"
              className="w-full h-full object-contain drop-shadow-[0_2px_6px_rgba(56,189,248,0.35)] transition-transform duration-300 group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Winget Package Manager
                <span className="text-[11px] px-2 py-0.5 rounded-full font-mono font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  v1.1.0
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  Live System
                </span>
              </h1>

              {systemStatus && (
                systemStatus.wingetAvailable ? (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    Winget Active {systemStatus.wingetVersion || ''}
                  </span>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                    Host: {systemStatus.platform}
                  </span>
                )
              )}

              {systemStatus?.isWindows && (
                systemStatus.isAdmin ? (
                  <span
                    className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    title="Running with Administrator privileges"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Admin
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onElevate}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition cursor-pointer"
                    title="Relaunch with Administrator privileges (fixes 0x80073D28 errors)"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                    <span>Run as Admin</span>
                  </button>
                )
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Live batch package installer and update manager powered by real Windows Package Manager (<code className="text-sky-300 font-mono">winget</code>)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60 text-xs text-slate-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span><strong className="text-white">{selectedCount}</strong> selected of <strong className="text-white">{packageCount}</strong></span>
          </div>

          <button
            onClick={onOpenDesktopBuild}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-950/60 hover:bg-indigo-900/60 text-xs font-semibold text-indigo-300 border border-indigo-700/60 transition cursor-pointer"
            title="Tauri Desktop Application build instructions and status"
          >
            <Laptop className="w-3.5 h-3.5 text-indigo-400" />
            <span>Desktop App (Tauri)</span>
          </button>

          <button
            onClick={onOpenScriptPreview}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition cursor-pointer"
            title="View generated PowerShell script and CLI commands"
          >
            <FileCode className="w-3.5 h-3.5 text-sky-400" />
            <span>View Script</span>
          </button>

          <button
            onClick={onExportJson}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition cursor-pointer"
            title="Download current packages as packages.json"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Export JSON</span>
          </button>

          <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span>Import JSON</span>
            <input
              type="file"
              accept=".json"
              onChange={onImportJson}
              className="hidden"
            />
          </label>

          {onCycleTheme && (
            <button
              type="button"
              onClick={onCycleTheme}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition cursor-pointer"
              title={`Theme: ${theme} (click to switch)`}
            >
              {theme === 'light' ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : theme === 'system' ? (
                <Monitor className="w-3.5 h-3.5 text-sky-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
              )}
              <span className="hidden sm:inline capitalize">{theme}</span>
            </button>
          )}

          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition cursor-pointer"
            title="Installer configuration options"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
