import React, { useState } from 'react';
import { CatalogPreset, PackageItem } from '../types';
import {
  Layers,
  Code2,
  Gamepad2,
  Film,
  Sparkles,
  Bookmark,
  BookmarkPlus,
  Trash2,
  Check,
  X,
  SlidersHorizontal,
} from 'lucide-react';

interface PresetSelectorProps {
  packages: PackageItem[];
  builtinPresets: CatalogPreset[];
  customPresets: CatalogPreset[];
  activePresetId: string | null;
  onApplyPreset: (preset: CatalogPreset) => void;
  onSaveCustomPreset: (name: string, description?: string) => void;
  onDeleteCustomPreset: (presetId: string) => void;
  isBusy: boolean;
}

const getPresetIcon = (id: string, isCustom?: boolean) => {
  if (isCustom) return <Bookmark className="w-3.5 h-3.5 text-amber-400" />;
  switch (id) {
    case 'developer':
      return <Code2 className="w-3.5 h-3.5 text-sky-400" />;
    case 'gaming':
      return <Gamepad2 className="w-3.5 h-3.5 text-rose-400" />;
    case 'creator':
      return <Film className="w-3.5 h-3.5 text-purple-400" />;
    case 'minimal':
      return <Sparkles className="w-3.5 h-3.5 text-emerald-400" />;
    case 'all':
    default:
      return <Layers className="w-3.5 h-3.5 text-indigo-400" />;
  }
};

export const PresetSelector: React.FC<PresetSelectorProps> = ({
  packages,
  builtinPresets,
  customPresets,
  activePresetId,
  onApplyPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  isBusy,
}) => {
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customDesc, setCustomDesc] = useState('');

  const selectedCount = packages.filter((p) => p.checked).length;
  const allPresets = [...builtinPresets, ...customPresets];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed, customDesc.trim() || undefined);
    setCustomName('');
    setCustomDesc('');
    setShowSaveModal(false);
  };

  return (
    <div className="px-3.5 py-2 border-b border-slate-800/80 bg-slate-950/60 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-xs font-semibold text-slate-300">Catalog Presets</span>
          <span className="text-[10px] text-slate-500 hidden sm:inline">
            (1-click bundle selection)
          </span>
        </div>

        <button
          onClick={() => setShowSaveModal(true)}
          disabled={isBusy || selectedCount === 0}
          title={
            selectedCount === 0
              ? 'Select at least one package to save as preset'
              : `Save current selection (${selectedCount} apps) as custom preset`
          }
          className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 disabled:opacity-40 rounded-lg border border-slate-700 transition cursor-pointer"
        >
          <BookmarkPlus className="w-3.5 h-3.5 text-amber-400" />
          <span>Save Current ({selectedCount})</span>
        </button>
      </div>

      {/* Preset Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {allPresets.map((preset) => {
          const isActive = activePresetId === preset.id;
          const matchingPackages = packages.filter((p) =>
            preset.packageIds.includes(p.id)
          );
          const totalInPreset = preset.packageIds.length;

          return (
            <div
              key={preset.id}
              className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer border ${
                isActive
                  ? 'bg-blue-600/25 text-blue-200 border-blue-500/50 shadow-sm shadow-blue-500/20'
                  : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border-slate-800'
              }`}
              onClick={() => onApplyPreset(preset)}
              title={`${preset.name}: ${preset.description} (${totalInPreset} packages)`}
            >
              {getPresetIcon(preset.id, preset.isCustom)}
              <span>{preset.name}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                  isActive
                    ? 'bg-blue-500/30 text-blue-200'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                {totalInPreset}
              </span>

              {preset.isCustom && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (
                      confirm(
                        `Delete custom preset "${preset.name}"?`
                      )
                    ) {
                      onDeleteCustomPreset(preset.id);
                    }
                  }}
                  className="opacity-0 group-hover:opacity-100 hover:text-rose-400 transition ml-0.5 p-0.5"
                  title="Delete preset"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Save Custom Preset Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-sm w-full p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <BookmarkPlus className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-semibold text-white">Save Custom Preset</h4>
              </div>
              <button
                onClick={() => setShowSaveModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Save your current selection of <strong className="text-sky-300">{selectedCount} package(s)</strong> as a reusable profile preset.
            </p>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Preset Profile Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. My Work Rig, Clean PC Setup"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full bg-slate-950 text-slate-100 text-xs rounded-lg px-3 py-1.5 border border-slate-700 focus:outline-none focus:border-blue-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Standard tools for web engineering"
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  className="w-full bg-slate-950 text-slate-100 text-xs rounded-lg px-3 py-1.5 border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowSaveModal(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!customName.trim()}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition shadow-sm"
                >
                  Save Preset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

