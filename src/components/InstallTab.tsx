import React, { useState, useMemo, useEffect } from 'react';
import { PackageItem, PackageCategory, CatalogPreset, WingetSearchResult } from '../types';
import { PresetSelector } from './PresetSelector';
import { searchWingetPackages } from '../utils/winget';
import {
  Search,
  Plus,
  Trash2,
  X,
  ChevronDown,
  ChevronRight,
  Code2,
  Globe,
  Wrench,
  Film,
  Gamepad2,
  Sparkles,
  Package,
  CheckSquare,
  Square,
  ChevronsDown,
  ChevronsUp,
  Loader2,
  ArrowDown,
  AlertCircle,
  Check,
} from 'lucide-react';
import { POPULAR_PACKAGE_SUGGESTIONS, PackageSuggestion } from '../data/packageSuggestions';

interface InstallTabProps {
  packages: PackageItem[];
  onTogglePackage: (id: string) => void;
  onToggleCategory?: (category: string, select: boolean) => void;
  onAddPackage: (pkg: PackageItem) => void;
  onRemovePackage: (id: string) => void;
  onUninstallPackage?: (pkg: PackageItem) => void;
  isBusy: boolean;
  builtinPresets?: CatalogPreset[];
  customPresets?: CatalogPreset[];
  activePresetId?: string | null;
  onApplyPreset?: (preset: CatalogPreset) => void;
  onSaveCustomPreset?: (name: string, description?: string) => void;
  onDeleteCustomPreset?: (presetId: string) => void;
}

const CATEGORIES: PackageCategory[] = [
  'All',
  'Development & AI',
  'Browsers & Internet',
  'System Utilities',
  'Media & Creation',
  'Gaming & Launchers',
  'AI Assistants',
];

const ORDERED_CATEGORIES: string[] = [
  'Development & AI',
  'Browsers & Internet',
  'System Utilities',
  'Media & Creation',
  'Gaming & Launchers',
  'AI Assistants',
];

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'Development & AI':
      return <Code2 className="w-4 h-4 text-sky-400" />;
    case 'Browsers & Internet':
      return <Globe className="w-4 h-4 text-emerald-400" />;
    case 'System Utilities':
      return <Wrench className="w-4 h-4 text-amber-400" />;
    case 'Media & Creation':
      return <Film className="w-4 h-4 text-purple-400" />;
    case 'Gaming & Launchers':
      return <Gamepad2 className="w-4 h-4 text-rose-400" />;
    case 'AI Assistants':
      return <Sparkles className="w-4 h-4 text-indigo-400" />;
    default:
      return <Package className="w-4 h-4 text-slate-400" />;
  }
};

export const InstallTab: React.FC<InstallTabProps> = ({
  packages,
  onTogglePackage,
  onToggleCategory,
  onAddPackage,
  onRemovePackage,
  onUninstallPackage,
  isBusy,
  builtinPresets,
  customPresets,
  activePresetId,
  onApplyPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PackageCategory>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newSource, setNewSource] = useState('winget');
  const [newCategory, setNewCategory] = useState<PackageCategory>('System Utilities');
  const [activeSuggestionField, setActiveSuggestionField] = useState<'name' | 'id' | null>(null);

  // Suggestions for Package Name field
  const nameSuggestions = useMemo(() => {
    const q = newName.trim().toLowerCase();
    if (!q) return [];
    return POPULAR_PACKAGE_SUGGESTIONS.filter(
      (s) => s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [newName]);

  // Suggestions for Package ID field
  const idSuggestions = useMemo(() => {
    const q = newId.trim().toLowerCase();
    if (!q) return [];
    return POPULAR_PACKAGE_SUGGESTIONS.filter(
      (s) => s.id.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [newId]);

  const handleSelectSuggestion = (suggestion: PackageSuggestion) => {
    setNewName(suggestion.name);
    setNewId(suggestion.id);
    setNewSource(suggestion.source || 'winget');
    setNewCategory(suggestion.category);
    setActiveSuggestionField(null);
  };

  // Live Winget Search state
  const [liveSearchQuery, setLiveSearchQuery] = useState('');
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveSearchResults, setLiveSearchResults] = useState<WingetSearchResult[]>([]);
  const [liveSearchSearched, setLiveSearchSearched] = useState(false);
  const [liveSearchError, setLiveSearchError] = useState<string | null>(null);

  const resetModalState = () => {
    setNewId('');
    setNewName('');
    setNewSource('winget');
    setNewCategory('System Utilities');
    setActiveSuggestionField(null);
    setLiveSearchQuery('');
    setLiveSearchResults([]);
    setLiveSearchSearched(false);
    setLiveSearchError(null);
  };

  const handleLiveSearch = async (queryToSearch?: string) => {
    const q = (queryToSearch ?? liveSearchQuery).trim();
    if (!q) return;
    setIsSearchingLive(true);
    setLiveSearchError(null);
    setLiveSearchSearched(true);
    try {
      const res = await searchWingetPackages(q, 25);
      if (res.error && res.results.length === 0) {
        setLiveSearchError(res.error);
      }
      setLiveSearchResults(res.results);
    } catch (err: any) {
      setLiveSearchError(err?.message || 'Failed to search Winget repository');
      setLiveSearchResults([]);
    } finally {
      setIsSearchingLive(false);
    }
  };

  const guessCategory = (name: string, id: string, match?: string): PackageCategory => {
    const lower = `${name} ${id} ${match || ''}`.toLowerCase();
    if (
      lower.includes('code') ||
      lower.includes('git') ||
      lower.includes('terminal') ||
      lower.includes('dev') ||
      lower.includes('sdk') ||
      lower.includes('rust') ||
      lower.includes('python') ||
      lower.includes('node') ||
      lower.includes('docker')
    ) {
      return 'Development & AI';
    }
    if (
      lower.includes('browser') ||
      lower.includes('chrome') ||
      lower.includes('firefox') ||
      lower.includes('edge') ||
      lower.includes('brave') ||
      lower.includes('torrent') ||
      lower.includes('network')
    ) {
      return 'Browsers & Internet';
    }
    if (
      lower.includes('game') ||
      lower.includes('steam') ||
      lower.includes('epic') ||
      lower.includes('launcher') ||
      lower.includes('play')
    ) {
      return 'Gaming & Launchers';
    }
    if (
      lower.includes('video') ||
      lower.includes('media') ||
      lower.includes('music') ||
      lower.includes('audio') ||
      lower.includes('vlc') ||
      lower.includes('studio') ||
      lower.includes('blender') ||
      lower.includes('gimp')
    ) {
      return 'Media & Creation';
    }
    if (lower.includes('chat') || lower.includes('copilot') || lower.includes('claude') || lower.includes('ai assistant')) {
      return 'AI Assistants';
    }
    return 'System Utilities';
  };

  const handleSelectLiveResult = (result: WingetSearchResult, directAdd = false) => {
    const cat = guessCategory(result.name, result.id, result.match);
    setNewName(result.name);
    setNewId(result.id);
    setNewSource(result.source === 'msstore' ? 'msstore' : 'winget');
    setNewCategory(cat);

    if (directAdd) {
      onAddPackage({
        id: result.id,
        name: result.name,
        source: result.source === 'msstore' ? 'msstore' : undefined,
        category: cat,
        checked: true,
        status: 'Ready',
      });
      setOpenCategories((prev) => ({ ...prev, [cat]: true }));
      setShowAddModal(false);
      resetModalState();
    }
  };

  // Accordion open/close state per category (all open by default)
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    ORDERED_CATEGORIES.forEach((cat) => {
      initial[cat] = true;
    });
    return initial;
  });

  const toggleAccordion = (cat: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  const handleExpandAll = () => {
    const updated: Record<string, boolean> = {};
    allDiscoveredCategories.forEach((cat) => {
      updated[cat] = true;
    });
    setOpenCategories(updated);
  };

  const handleCollapseAll = () => {
    const updated: Record<string, boolean> = {};
    allDiscoveredCategories.forEach((cat) => {
      updated[cat] = false;
    });
    setOpenCategories(updated);
  };

  // Find all distinct categories present in packages
  const allDiscoveredCategories = useMemo(() => {
    const cats = new Set<string>(ORDERED_CATEGORIES);
    packages.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats);
  }, [packages]);

  // Filter packages based on real-time search query and category filter pill
  const filteredPackages = useMemo(() => {
    const query = search.trim().toLowerCase();
    return packages.filter((pkg) => {
      const matchesSearch =
        !query ||
        pkg.name.toLowerCase().includes(query) ||
        pkg.id.toLowerCase().includes(query) ||
        (pkg.description && pkg.description.toLowerCase().includes(query));

      const matchesCategory =
        selectedCategory === 'All' || pkg.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [packages, search, selectedCategory]);

  // Group filtered packages by category
  const groupedPackages = useMemo(() => {
    const groups: Record<string, PackageItem[]> = {};

    allDiscoveredCategories.forEach((cat) => {
      groups[cat] = [];
    });

    filteredPackages.forEach((pkg) => {
      const cat = pkg.category || 'System Utilities';
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(pkg);
    });

    return groups;
  }, [filteredPackages, allDiscoveredCategories]);

  // Auto-expand categories when user types a search query
  useEffect(() => {
    if (search.trim()) {
      const expanded: Record<string, boolean> = {};
      Object.entries(groupedPackages).forEach(([cat, items]) => {
        if (items.length > 0) {
          expanded[cat] = true;
        }
      });
      setOpenCategories((prev) => ({ ...prev, ...expanded }));
    }
  }, [search, groupedPackages]);

  const handleCategorySelectToggle = (categoryName: string, select: boolean) => {
    if (onToggleCategory) {
      onToggleCategory(categoryName, select);
    } else {
      const catPackages = packages.filter((p) => (p.category || 'System Utilities') === categoryName);
      catPackages.forEach((p) => {
        if (p.checked !== select) {
          onTogglePackage(p.id);
        }
      });
    }
  };

  const handleCreatePackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newId.trim() || !newName.trim()) return;

    onAddPackage({
      id: newId.trim(),
      name: newName.trim(),
      source: newSource === 'msstore' ? 'msstore' : undefined,
      category: newCategory,
      checked: true,
      status: 'Ready',
    });

    // Ensure the category accordion of the new package is open
    setOpenCategories((prev) => ({
      ...prev,
      [newCategory]: true,
    }));

    resetModalState();
    setShowAddModal(false);
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'Installing':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            Installing...
          </span>
        );
      case 'Uninstalling':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
            Uninstalling...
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

  // Visible categories to display (hide empty categories when filtered)
  const visibleCategories = allDiscoveredCategories.filter((cat) => {
    const items = groupedPackages[cat] || [];
    return items.length > 0;
  });

  return (
    <div className="flex flex-col h-full bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-xl">
      {/* Real-time Search and Action Toolbar */}
      <div className="p-3.5 border-b border-slate-800 bg-slate-900/90 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-lg">
          <label htmlFor="package-search-input" className="sr-only">
            Filter packages by name or ID
          </label>
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="package-search-input"
            type="text"
            placeholder="Filter packages by name or ID in real-time (e.g. Git, 7zip)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearch('');
            }}
            disabled={isBusy}
            className="w-full bg-slate-950/80 text-slate-100 text-xs rounded-lg pl-9 pr-20 py-2 border border-slate-700 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-slate-500 transition shadow-inner"
          />

          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                disabled={isBusy}
                className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
                title="Clear filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700/60">
              {filteredPackages.length}/{packages.length}
            </span>
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          disabled={isBusy}
          className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition shadow-sm cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Package</span>
        </button>
      </div>

      {/* Multi-Profile Preset Selector */}
      {builtinPresets && onApplyPreset && onSaveCustomPreset && onDeleteCustomPreset && (
        <PresetSelector
          packages={packages}
          builtinPresets={builtinPresets}
          customPresets={customPresets || []}
          activePresetId={activePresetId || null}
          onApplyPreset={onApplyPreset}
          onSaveCustomPreset={onSaveCustomPreset}
          onDeleteCustomPreset={onDeleteCustomPreset}
          isBusy={isBusy}
        />
      )}

      {/* Category Pills & Accordion Controls */}
      <div className="px-3.5 py-2 border-b border-slate-800/80 bg-slate-950/40 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-blue-600/30 text-blue-300 border border-blue-500/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0 border-l border-slate-800 pl-2">
          <button
            onClick={handleExpandAll}
            className="flex items-center gap-1 px-2 py-1 text-[11px] text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded transition cursor-pointer"
            title="Expand all category sections"
          >
            <ChevronsDown className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Expand All</span>
          </button>
          <button
            onClick={handleCollapseAll}
            className="flex items-center gap-1 px-2 py-1 text-[11px] text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded transition cursor-pointer"
            title="Collapse all category sections"
          >
            <ChevronsUp className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Collapse All</span>
          </button>
        </div>
      </div>

      {/* Accordion Grouped Packages List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-950/20">
        {filteredPackages.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            <div className="flex flex-col items-center justify-center gap-2">
              <p className="font-medium text-slate-300">
                No packages found matching &quot;{search}&quot;
              </p>
              <p className="text-slate-500 text-[11px]">
                Try searching with a different name or package ID (e.g. 7zip, Git, Chrome)
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="mt-2 px-3 py-1 text-xs text-sky-400 bg-sky-950/40 hover:bg-sky-900/60 rounded-md border border-sky-800/50 transition cursor-pointer"
                >
                  Clear search
                </button>
              )}
            </div>
          </div>
        ) : (
          visibleCategories.map((category) => {
            const items = groupedPackages[category] || [];
            const isOpen = openCategories[category] ?? true;
            const selectedCount = items.filter((p) => p.checked).length;
            const allSelected = items.length > 0 && selectedCount === items.length;

            return (
              <div
                key={category}
                className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/90 shadow-sm transition"
              >
                {/* Accordion Header */}
                <div
                  onClick={() => toggleAccordion(category)}
                  className="px-4 py-2.5 bg-slate-850/80 hover:bg-slate-800/70 border-b border-slate-800/80 flex items-center justify-between cursor-pointer select-none transition"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-slate-400 transition-transform duration-200">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-sky-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </span>
                    <div className="p-1.5 rounded-lg bg-slate-800/80 border border-slate-700/50">
                      {getCategoryIcon(category)}
                    </div>
                    <span className="font-semibold text-xs text-slate-100 tracking-wide">
                      {category}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700/60">
                      {items.length} {items.length === 1 ? 'package' : 'packages'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                    <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
                      <strong className={selectedCount > 0 ? 'text-sky-300' : 'text-slate-500'}>
                        {selectedCount}
                      </strong>{' '}
                      selected
                    </span>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCategorySelectToggle(category, !allSelected)}
                      className={`text-[11px] font-medium px-2 py-0.5 rounded border transition cursor-pointer ${
                        allSelected
                          ? 'bg-blue-900/30 text-blue-300 border-blue-700/50 hover:bg-blue-900/50'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                      }`}
                    >
                      {allSelected ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>
                </div>

                {/* Accordion Body: Table of Packages */}
                {isOpen && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-950/60 text-slate-400 font-medium border-b border-slate-800/80">
                        <tr>
                          <th className="py-2 px-3 w-10 text-center">
                            <span className="text-[10px] uppercase font-mono text-slate-500">Sel</span>
                          </th>
                          <th className="py-2 px-3 font-medium">Package</th>
                          <th className="py-2 px-3 font-medium">Package ID</th>
                          <th className="py-2 px-3 font-medium w-24">Source</th>
                          <th className="py-2 px-3 font-medium w-28">Status</th>
                          <th className="py-2 px-3 font-medium w-20 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50 font-mono text-slate-300">
                        {items.map((pkg) => (
                          <tr
                            key={pkg.id}
                            onClick={() => !isBusy && onTogglePackage(pkg.id)}
                            className={`hover:bg-slate-800/40 transition cursor-pointer select-none ${
                              pkg.checked ? 'bg-blue-950/10' : ''
                            }`}
                          >
                            <td className="py-2 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={!!pkg.checked}
                                onChange={() => onTogglePackage(pkg.id)}
                                disabled={isBusy}
                                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-blue-600"
                              />
                            </td>
                            <td className="py-2 px-3 font-sans font-medium text-slate-100">
                              <div className="flex flex-col">
                                <span>{pkg.name}</span>
                                {pkg.description && (
                                  <span className="text-[11px] text-slate-400 font-normal line-clamp-1">
                                    {pkg.description}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2 px-3 text-slate-400 text-[11px] select-all">
                              {pkg.id}
                            </td>
                            <td className="py-2 px-3">
                              {pkg.source === 'msstore' ? (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                  msstore
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                                  winget
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3">
                              {getStatusBadge(pkg.status)}
                            </td>
                            <td className="py-2 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-center gap-1">
                                {onUninstallPackage && (
                                  <button
                                    type="button"
                                    onClick={() => onUninstallPackage(pkg)}
                                    disabled={isBusy || pkg.status === 'Uninstalling'}
                                    title={`Uninstall ${pkg.name} from Windows PC`}
                                    className="p-1 hover:text-rose-300 text-rose-400/80 rounded hover:bg-rose-950/40 transition cursor-pointer disabled:opacity-30"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onRemovePackage(pkg.id)}
                                  disabled={isBusy}
                                  title="Remove from catalog list"
                                  className="p-1 hover:text-slate-200 text-slate-500 rounded hover:bg-slate-800 transition cursor-pointer disabled:opacity-30"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Custom Package Modal with Live Winget Search & Autocomplete */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl relative">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <span>Add Winget Package</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                    Live Winget Search
                  </span>
                  <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    Autocomplete
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Search 10,000+ packages in real time via Windows Package Manager, or choose popular picks below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  resetModalState();
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Winget Search Bar */}
            <div className="my-3 p-3 rounded-xl bg-slate-950/80 border border-teal-500/30 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-teal-300 flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-teal-400" />
                  <span>Query Live Winget Repository</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  winget search
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={liveSearchQuery}
                    onChange={(e) => setLiveSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleLiveSearch();
                      }
                    }}
                    placeholder="Search package (e.g. neovim, spotify, obsidian, powershell)..."
                    className="w-full bg-slate-900 border border-slate-700 focus:border-teal-500 rounded-lg pl-3 pr-8 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none transition"
                  />
                  {liveSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setLiveSearchQuery('');
                        setLiveSearchResults([]);
                        setLiveSearchSearched(false);
                        setLiveSearchError(null);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isSearchingLive || !liveSearchQuery.trim()}
                  onClick={() => handleLiveSearch()}
                  className="px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  {isSearchingLive ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Searching...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5" />
                      <span>Search</span>
                    </>
                  )}
                </button>
              </div>

              {/* Live Search Status / Results Display */}
              {isSearchingLive && (
                <div className="py-3 flex items-center justify-center gap-2 text-xs text-teal-300">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-400" />
                  <span>Querying Windows Package Manager catalog...</span>
                </div>
              )}

              {liveSearchError && !isSearchingLive && (
                <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/30 flex items-start gap-2 text-xs text-red-300">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{liveSearchError}</span>
                </div>
              )}

              {liveSearchSearched && !isSearchingLive && liveSearchResults.length === 0 && !liveSearchError && (
                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
                  No packages found matching &quot;{liveSearchQuery}&quot;. Try another query or enter package details manually below.
                </div>
              )}

              {liveSearchResults.length > 0 && !isSearchingLive && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                    <span>Found {liveSearchResults.length} package(s):</span>
                    <span className="text-[10px] text-teal-400">Click &quot;Autofill&quot; or &quot;+ Add&quot;</span>
                  </div>
                  <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-800 divide-y divide-slate-800/80 bg-slate-900/90">
                    {liveSearchResults.map((res) => (
                      <div
                        key={`${res.source}-${res.id}`}
                        className="p-2 hover:bg-slate-800/60 transition flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-slate-200">
                              {res.name}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded font-mono bg-slate-800 text-slate-300 border border-slate-700">
                              v{res.version}
                            </span>
                            {res.source === 'msstore' ? (
                              <span className="text-[10px] px-1.5 py-0.2 rounded font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                msstore
                              </span>
                            ) : (
                              <span className="text-[10px] px-1.5 py-0.2 rounded font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                                winget
                              </span>
                            )}
                            {res.match && (
                              <span className="text-[10px] text-amber-300/80 bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">
                                {res.match}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-sky-400 truncate mt-0.5">
                            {res.id}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSelectLiveResult(res, false)}
                            title="Autofill form below"
                            className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 flex items-center gap-1 transition cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3 text-sky-400" />
                            <span>Autofill</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectLiveResult(res, true)}
                            title="Add directly to catalog"
                            className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-teal-600 hover:bg-teal-500 text-white flex items-center gap-1 transition cursor-pointer shadow-sm"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Popular Quick Picks */}
            <div className="my-2.5 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5">
              <span className="text-[11px] font-medium text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>Popular quick picks:</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Windows Terminal',
                  'Docker Desktop',
                  'VLC media player',
                  'Discord',
                  'Postman',
                  'Node.js (LTS)',
                  'Bitwarden',
                  'Brave Browser',
                ].map((quickName) => {
                  const match = POPULAR_PACKAGE_SUGGESTIONS.find((s) => s.name === quickName);
                  if (!match) return null;
                  return (
                    <button
                      key={match.id}
                      type="button"
                      onClick={() => handleSelectSuggestion(match)}
                      className="px-2 py-0.5 rounded-md text-[10px] bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-sky-300 border border-slate-700 hover:border-sky-500/50 transition cursor-pointer"
                    >
                      + {match.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleCreatePackage} className="space-y-4">
              {/* Package Name Input with Autocomplete */}
              <div className="relative">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Package Name
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => {
                      setNewName(e.target.value);
                      setActiveSuggestionField('name');
                    }}
                    onFocus={() => setActiveSuggestionField('name')}
                    placeholder="Type name (e.g. VLC, Docker, Discord, Terminal)..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 transition"
                  />
                  {newName && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewName('');
                        setActiveSuggestionField(null);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Name Autocomplete Dropdown */}
                {activeSuggestionField === 'name' && nameSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl max-h-52 overflow-y-auto divide-y divide-slate-800/80 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3 py-1.5 bg-slate-900/90 text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                      <span>Matching Packages</span>
                      <span>Click to autofill</span>
                    </div>
                    {nameSuggestions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectSuggestion(item);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-blue-950/40 transition cursor-pointer flex flex-col gap-0.5 group"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-slate-200 group-hover:text-blue-300">
                            {item.name}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {item.source === 'msstore' ? (
                              <span className="text-[10px] px-1 py-0.2 rounded font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                msstore
                              </span>
                            ) : (
                              <span className="text-[10px] px-1 py-0.2 rounded font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                                winget
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400">
                              {item.category}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono text-sky-400 text-[10px]">
                            {item.id}
                          </span>
                          <span className="text-[10px] text-slate-500 line-clamp-1 max-w-[200px]">
                            {item.description}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Package ID Input with Autocomplete */}
              <div className="relative">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Package ID
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={newId}
                    onChange={(e) => {
                      setNewId(e.target.value);
                      setActiveSuggestionField('id');
                    }}
                    onFocus={() => setActiveSuggestionField('id')}
                    placeholder="Type package ID (e.g. VideoLAN.VLC, Docker.DockerDesktop)..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-blue-500 transition"
                  />
                  {newId && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewId('');
                        setActiveSuggestionField(null);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* ID Autocomplete Dropdown */}
                {activeSuggestionField === 'id' && idSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl max-h-52 overflow-y-auto divide-y divide-slate-800/80 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3 py-1.5 bg-slate-900/90 text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                      <span>Matching Package IDs</span>
                      <span>Click to autofill</span>
                    </div>
                    {idSuggestions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectSuggestion(item);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-blue-950/40 transition cursor-pointer flex flex-col gap-0.5 group"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-medium text-sky-400 group-hover:text-blue-300">
                            {item.id}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {item.source === 'msstore' ? (
                              <span className="text-[10px] px-1 py-0.2 rounded font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                msstore
                              </span>
                            ) : (
                              <span className="text-[10px] px-1 py-0.2 rounded font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                                winget
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400">
                              {item.name}
                            </span>
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-500 line-clamp-1">
                          {item.description}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Repository Source
                  </label>
                  <select
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="winget">winget (Default)</option>
                    <option value="msstore">msstore (MS Store)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as PackageCategory)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetModalState();
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white transition shadow-sm cursor-pointer"
                >
                  Add Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
