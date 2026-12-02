export type PackageSource = 'winget' | 'msstore' | string;

export type PackageCategory = 
  | 'All'
  | 'Development & AI'
  | 'Browsers & Internet'
  | 'System Utilities'
  | 'Media & Creation'
  | 'Gaming & Launchers'
  | 'AI Assistants';

export interface PackageItem {
  id: string;
  name: string;
  source?: PackageSource;
  category?: PackageCategory;
  description?: string;
  version?: string;
  checked?: boolean;
  status?: 'Ready' | 'Queued' | 'Installing' | 'Updating' | 'Uninstalling' | 'Done' | 'Failed' | 'Skipped';
}

export interface UpdatePackageItem {
  id: string;
  name: string;
  version: string;
  available: string;
  source: PackageSource;
  checked?: boolean;
  status?: 'Ready' | 'Queued' | 'Updating' | 'Done' | 'Failed' | 'Skipped';
}

export interface InstalledPackageItem {
  id: string;
  name: string;
  version: string;
  available?: string;
  source: PackageSource;
  checked?: boolean;
  status?: 'Ready' | 'Queued' | 'Uninstalling' | 'Done' | 'Failed' | 'Skipped';
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
  message: string;
  details?: string[];
}

export interface InstallOptions {
  silent: boolean;
  acceptAgreements: boolean;
  force: boolean;
  includeUnknown: boolean;
  closeConflictingProcesses: boolean;
  overrideArgs?: string;
}

export interface SystemStatus {
  platform: string;
  isWindows: boolean;
  wingetAvailable: boolean;
  wingetVersion: string | null;
  nodeVersion: string;
  host: string;
  isTauri?: boolean;
  isAdmin?: boolean;
}

export interface CatalogPreset {
  id: string;
  name: string;
  description: string;
  packageIds: string[];
  isCustom?: boolean;
}

export interface WingetSearchResult {
  name: string;
  id: string;
  version: string;
  match?: string;
  source: string;
}
