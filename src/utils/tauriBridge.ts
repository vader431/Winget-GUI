import { UpdatePackageItem, SystemStatus, InstallOptions, WingetSearchResult } from '../types';

export function isTauriApp(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean((window as any).__TAURI_INTERNALS__ || (window as any).__TAURI__)
  );
}

export async function checkTauriSystemStatus(): Promise<SystemStatus | null> {
  if (!isTauriApp()) return null;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const result = await invoke<{
      platform: string;
      is_windows: boolean;
      winget_available: boolean;
      winget_version: string | null;
      is_admin?: boolean;
    }>('check_system_status');

    return {
      platform: result.platform,
      isWindows: result.is_windows,
      wingetAvailable: result.winget_available,
      wingetVersion: result.winget_version,
      nodeVersion: 'Tauri Native',
      host: 'localhost (Desktop Native)',
      isTauri: true,
      isAdmin: result.is_admin ?? false,
    };
  } catch (err) {
    console.warn('Error invoking Tauri check_system_status:', err);
    return null;
  }
}

export async function relaunchTauriAsAdmin(): Promise<{ success: boolean; message?: string }> {
  if (!isTauriApp()) {
    return { success: false, message: 'Not running inside Tauri desktop app' };
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const res = await invoke<{ success: boolean; message?: string }>('relaunch_as_admin');
    return res;
  } catch (err: any) {
    return { success: false, message: err?.message || String(err) };
  }
}

export async function scanTauriUpdates(): Promise<{
  wingetAvailable: boolean;
  updates: Array<{ name: string; id: string; version: string; available: string; source: string }>;
  error?: string;
}> {
  if (!isTauriApp()) {
    throw new Error('Not running inside Tauri desktop app');
  }

  const { invoke } = await import('@tauri-apps/api/core');
  try {
    const updates = await invoke<
      Array<{ name: string; id: string; version: string; available: string; source: string }>
    >('scan_winget_updates');
    return {
      wingetAvailable: true,
      updates,
    };
  } catch (err: any) {
    return {
      wingetAvailable: false,
      updates: [],
      error: err?.message || String(err),
    };
  }
}

export async function scanTauriInstalled(): Promise<{
  wingetAvailable: boolean;
  packages: Array<{ name: string; id: string; version: string; available?: string; source: string }>;
  error?: string;
}> {
  if (!isTauriApp()) {
    throw new Error('Not running inside Tauri desktop app');
  }

  const { invoke } = await import('@tauri-apps/api/core');
  try {
    const packages = await invoke<
      Array<{ name: string; id: string; version: string; available?: string; source: string }>
    >('scan_winget_installed');
    return {
      wingetAvailable: true,
      packages,
    };
  } catch (err: any) {
    return {
      wingetAvailable: false,
      packages: [],
      error: err?.message || String(err),
    };
  }
}

export async function searchTauriPackages(
  query: string,
  count?: number
): Promise<{
  wingetAvailable: boolean;
  results: WingetSearchResult[];
  error?: string;
}> {
  if (!isTauriApp()) {
    throw new Error('Not running inside Tauri desktop app');
  }

  const { invoke } = await import('@tauri-apps/api/core');
  try {
    const rawResults = await invoke<
      Array<{
        name: string;
        id: string;
        version: string;
        match_field?: string;
        source: string;
      }>
    >('search_winget_packages', {
      query,
      count: count ?? 20,
    });

    const results: WingetSearchResult[] = rawResults.map((r) => ({
      name: r.name,
      id: r.id,
      version: r.version,
      match: r.match_field,
      source: r.source,
    }));

    return {
      wingetAvailable: true,
      results,
    };
  } catch (err: any) {
    return {
      wingetAvailable: false,
      results: [],
      error: err?.message || String(err),
    };
  }
}

export async function killConflictingProcessTauri(processName: string): Promise<boolean> {
  if (!isTauriApp()) return false;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const res = await invoke<{ success: boolean }>('kill_conflicting_process', {
      processName,
    });
    return res.success;
  } catch {
    return false;
  }
}

export async function cancelTauriExecution(): Promise<boolean> {
  if (!isTauriApp()) return false;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const res = await invoke<{ success: boolean }>('cancel_winget_execution');
    return res.success;
  } catch (err) {
    console.warn('Failed to cancel Tauri execution:', err);
    return false;
  }
}

export async function executeTauriStream(
  operationType: 'install' | 'upgrade' | 'uninstall',
  pkg: { id: string; name: string; source?: string },
  options: InstallOptions,
  onLog: (line: string, level: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR') => void,
  abortSignal?: AbortSignal
): Promise<{ success: boolean; exitCode: number; errorDetails?: string[] }> {
  const { invoke } = await import('@tauri-apps/api/core');
  const { listen } = await import('@tauri-apps/api/event');

  let unlisten: (() => void) | null = null;
  const abortListener = () => {
    cancelTauriExecution().catch(() => {});
  };

  if (abortSignal) {
    if (abortSignal.aborted) {
      abortListener();
    } else {
      abortSignal.addEventListener('abort', abortListener, { once: true });
    }
  }

  try {
    unlisten = await listen<{ line: string; level: string }>('winget-log', (event) => {
      const level = (event.payload.level?.toUpperCase() || 'INFO') as
        | 'INFO'
        | 'SUCCESS'
        | 'WARNING'
        | 'ERROR';
      onLog(event.payload.line, level);
    });

    const result = await invoke<{
      success: boolean;
      exit_code: number;
      message?: string;
    }>('execute_winget_stream', {
      operationType,
      packageId: pkg.id,
      source: pkg.source || null,
      silent: options.silent,
      acceptAgreements: options.acceptAgreements,
      force: options.force,
      includeUnknown: options.includeUnknown,
      closeConflicts: options.closeConflictingProcesses ?? true,
      overrideArgs: options.overrideArgs || null,
    });

    return {
      success: result.success,
      exitCode: result.exit_code,
      errorDetails: result.message ? [result.message] : undefined,
    };
  } catch (err: any) {
    return {
      success: false,
      exitCode: 1,
      errorDetails: [err?.message || String(err)],
    };
  } finally {
    if (unlisten) unlisten();
    if (abortSignal) {
      abortSignal.removeEventListener('abort', abortListener);
    }
  }
}
