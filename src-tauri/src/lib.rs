use serde::{Deserialize, Serialize};
use std::io::{BufRead, BufReader};
use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager};

#[derive(Default)]
pub struct AppProcessState {
    pub active_pid: Arc<Mutex<Option<u32>>>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SystemStatusInfo {
    pub platform: String,
    pub is_windows: bool,
    pub winget_available: bool,
    pub winget_version: Option<String>,
    pub is_admin: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct UpdateItem {
    pub name: String,
    pub id: String,
    pub version: String,
    pub available: String,
    pub source: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct InstalledItem {
    pub name: String,
    pub id: String,
    pub version: String,
    pub available: Option<String>,
    pub source: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SearchResultItem {
    pub name: String,
    pub id: String,
    pub version: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub match_field: Option<String>,
    pub source: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LogPayload {
    pub line: String,
    pub level: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CommandResult {
    pub success: bool,
    pub exit_code: i32,
    pub message: Option<String>,
}

/// Helper to configure process on Windows to hide console window
#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

fn configure_silent_command(cmd: &mut Command) {
    #[cfg(target_os = "windows")]
    {
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
}

fn kill_conflicting_process_internal(process_name: &str) -> CommandResult {
    if !cfg!(target_os = "windows") {
        return CommandResult {
            success: true,
            exit_code: 0,
            message: Some("Non-windows environment".to_string()),
        };
    }

    let mut cmd = Command::new("taskkill");
    cmd.args(["/F", "/IM", process_name, "/T"]);
    cmd.stdin(Stdio::null());
    configure_silent_command(&mut cmd);

    match cmd.status() {
        Ok(status) => CommandResult {
            success: status.success(),
            exit_code: status.code().unwrap_or(0),
            message: Some(format!("Terminated {}", process_name)),
        },
        Err(err) => CommandResult {
            success: false,
            exit_code: 1,
            message: Some(err.to_string()),
        },
    }
}

/// Check system platform and winget availability asynchronously without blocking UI thread
#[tauri::command]
async fn check_system_status() -> Result<SystemStatusInfo, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let is_windows = cfg!(target_os = "windows");
        let platform = std::env::consts::OS.to_string();

        let mut cmd = Command::new("winget");
        cmd.arg("--version");
        cmd.stdin(Stdio::null());
        configure_silent_command(&mut cmd);

        let (winget_available, winget_version) = match cmd.output() {
            Ok(output) if output.status.success() => {
                let ver = String::from_utf8_lossy(&output.stdout).trim().to_string();
                (true, Some(ver))
            }
            _ => (false, None),
        };

        let is_admin = if is_windows {
            let mut admin_cmd = Command::new("cmd");
            admin_cmd.args(["/C", "net", "session"]);
            admin_cmd.stdin(Stdio::null());
            admin_cmd.stdout(Stdio::null());
            admin_cmd.stderr(Stdio::null());
            configure_silent_command(&mut admin_cmd);
            admin_cmd.status().map(|s| s.success()).unwrap_or(false)
        } else {
            false
        };

        SystemStatusInfo {
            platform,
            is_windows,
            winget_available,
            winget_version,
            is_admin,
        }
    })
    .await
    .map_err(|e| e.to_string())
}

/// Relaunch the Tauri desktop application with Administrator privileges (UAC prompt)
#[tauri::command]
async fn relaunch_as_admin(app: AppHandle) -> Result<CommandResult, String> {
    if !cfg!(target_os = "windows") {
        return Ok(CommandResult {
            success: false,
            exit_code: 1,
            message: Some("Elevation is only supported on Windows.".to_string()),
        });
    }

    let exe_path = std::env::current_exe().map_err(|e| e.to_string())?;
    let exe_str = exe_path.to_string_lossy().to_string();

    let result = tauri::async_runtime::spawn_blocking(move || {
        let escaped = exe_str.replace('\'', "''");
        let ps_script = format!("Start-Process -FilePath '{}' -Verb RunAs", escaped);
        let mut cmd = Command::new("powershell");
        cmd.args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &ps_script]);
        cmd.stdin(Stdio::null());
        configure_silent_command(&mut cmd);

        match cmd.status() {
            Ok(status) if status.success() => CommandResult {
                success: true,
                exit_code: 0,
                message: Some("Relaunching with Administrator privileges...".to_string()),
            },
            Ok(status) => CommandResult {
                success: false,
                exit_code: status.code().unwrap_or(1),
                message: Some("UAC elevation was cancelled or failed.".to_string()),
            },
            Err(e) => CommandResult {
                success: false,
                exit_code: 1,
                message: Some(e.to_string()),
            },
        }
    })
    .await
    .map_err(|e| e.to_string())?;

    if result.success {
        app.exit(0);
    }

    Ok(result)
}

/// Terminate conflicting process by name (e.g. EpicGamesLauncher.exe, ffmpeg.exe) asynchronously
#[tauri::command]
async fn kill_conflicting_process(process_name: String) -> Result<CommandResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        kill_conflicting_process_internal(&process_name)
    })
    .await
    .map_err(|e| e.to_string())
}

/// Cancel currently running winget process tree asynchronously
#[tauri::command]
async fn cancel_winget_execution(app: AppHandle) -> Result<CommandResult, String> {
    let state = app.state::<AppProcessState>();
    let pid_opt = {
        let guard = state.active_pid.lock().map_err(|e| e.to_string())?;
        *guard
    };

    if let Some(pid) = pid_opt {
        tauri::async_runtime::spawn_blocking(move || {
            if cfg!(target_os = "windows") {
                let mut cmd = Command::new("taskkill");
                cmd.args(["/F", "/PID", &pid.to_string(), "/T"]);
                cmd.stdin(Stdio::null());
                configure_silent_command(&mut cmd);
                let _ = cmd.status();
            }
            CommandResult {
                success: true,
                exit_code: 0,
                message: Some(format!("Terminated active process tree with PID {}", pid)),
            }
        })
        .await
        .map_err(|e| e.to_string())
    } else {
        Ok(CommandResult {
            success: true,
            exit_code: 0,
            message: Some("No active process to terminate".to_string()),
        })
    }
}

/// List pinned package IDs using winget pin list
#[tauri::command]
async fn list_winget_pins() -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let mut cmd = Command::new("winget");
        cmd.args(["pin", "list", "--accept-source-agreements"]);
        cmd.stdin(Stdio::null());
        configure_silent_command(&mut cmd);

        let output = cmd.output().map_err(|e| e.to_string())?;
        let stdout = String::from_utf8_lossy(&output.stdout);
        let lines: Vec<&str> = stdout.lines().collect();

        let mut header_idx = None;
        for (idx, line) in lines.iter().enumerate() {
            if line.contains("Name") && line.contains("Id") && line.contains("Version") {
                header_idx = Some(idx);
                break;
            }
        }

        let mut pinned = Vec::new();
        if let Some(idx) = header_idx {
            let header = lines[idx];
            let id_start = header.find("Id").unwrap_or(0);
            let ver_start = header.find("Version").unwrap_or(id_start);

            for line in lines.iter().skip(idx + 1) {
                let trimmed = line.trim();
                if trimmed.is_empty() || trimmed.starts_with('-') || line.len() <= id_start {
                    continue;
                }
                let end = if ver_start > id_start {
                    std::cmp::min(line.len(), ver_start)
                } else {
                    line.len()
                };
                let id = line[id_start..end].trim().to_string();
                if !id.is_empty() {
                    pinned.push(id);
                }
            }
        }

        Ok(pinned)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Pin a package to exclude it from bulk upgrades
#[tauri::command]
async fn pin_winget_package(package_id: String) -> Result<CommandResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut cmd = Command::new("winget");
        cmd.args(["pin", "add", "--id", &package_id, "--accept-source-agreements"]);
        cmd.stdin(Stdio::null());
        configure_silent_command(&mut cmd);

        match cmd.output() {
            Ok(out) => CommandResult {
                success: out.status.success(),
                exit_code: out.status.code().unwrap_or(1),
                message: Some(String::from_utf8_lossy(&out.stdout).trim().to_string()),
            },
            Err(e) => CommandResult {
                success: false,
                exit_code: 1,
                message: Some(e.to_string()),
            },
        }
    })
    .await
    .map_err(|e| e.to_string())
}

/// Unpin a previously pinned package
#[tauri::command]
async fn unpin_winget_package(package_id: String) -> Result<CommandResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut cmd = Command::new("winget");
        cmd.args(["pin", "remove", "--id", &package_id, "--accept-source-agreements"]);
        cmd.stdin(Stdio::null());
        configure_silent_command(&mut cmd);

        match cmd.output() {
            Ok(out) => CommandResult {
                success: out.status.success(),
                exit_code: out.status.code().unwrap_or(1),
                message: Some(String::from_utf8_lossy(&out.stdout).trim().to_string()),
            },
            Err(e) => CommandResult {
                success: false,
                exit_code: 1,
                message: Some(e.to_string()),
            },
        }
    })
    .await
    .map_err(|e| e.to_string())
}

/// Scan for available winget upgrades asynchronously on worker thread pool
#[tauri::command]
async fn scan_winget_updates() -> Result<Vec<UpdateItem>, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let mut cmd = Command::new("winget");
        cmd.args(["upgrade", "--accept-source-agreements", "--include-unknown"]);
        cmd.stdin(Stdio::null());
        configure_silent_command(&mut cmd);

        let output = cmd.output().map_err(|e| e.to_string())?;
        let stdout = String::from_utf8_lossy(&output.stdout);

        let mut updates = Vec::new();
        let lines: Vec<&str> = stdout.lines().collect();
        let mut header_idx = None;

        for (idx, line) in lines.iter().enumerate() {
            if line.contains("Name") && line.contains("Id") && line.contains("Version") && line.contains("Available") {
                header_idx = Some(idx);
                break;
            }
        }

        if let Some(idx) = header_idx {
            let header = lines[idx];
            let id_start = header.find("Id").unwrap_or(0);
            let ver_start = header.find("Version").unwrap_or(id_start);
            let avail_start = header.find("Available").unwrap_or(ver_start);
            let src_start = header.find("Source").unwrap_or(avail_start);

            for line in lines.iter().skip(idx + 1) {
                let trimmed = line.trim();
                if trimmed.is_empty() || trimmed.starts_with('-') || trimmed.ends_with("upgrades available.") {
                    continue;
                }
                if line.len() <= src_start {
                    continue;
                }

                let name = line[..id_start].trim().to_string();
                let id = line[id_start..ver_start].trim().to_string();
                let version = line[ver_start..avail_start].trim().to_string();
                let available = line[avail_start..src_start].trim().to_string();
                let source = line[src_start..].trim().to_string();

                if !name.is_empty() && !id.is_empty() && !available.is_empty() {
                    updates.push(UpdateItem {
                        name,
                        id,
                        version,
                        available,
                        source: if source.is_empty() { "winget".to_string() } else { source },
                    });
                }
            }
        }

        Ok(updates)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Scan currently installed software asynchronously using winget list (winget source only)
#[tauri::command]
async fn scan_winget_installed() -> Result<Vec<InstalledItem>, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let mut cmd = Command::new("winget");
        cmd.args(["list", "--source", "winget", "--accept-source-agreements"]);
        cmd.stdin(Stdio::null());
        configure_silent_command(&mut cmd);

        let output = cmd.output().map_err(|e| e.to_string())?;
        let stdout = String::from_utf8_lossy(&output.stdout);

        let mut installed = Vec::new();
        let lines: Vec<&str> = stdout.lines().collect();
        let mut header_idx = None;

        for (idx, line) in lines.iter().enumerate() {
            if line.contains("Name") && line.contains("Id") && line.contains("Version") {
                header_idx = Some(idx);
                break;
            }
        }

        if let Some(idx) = header_idx {
            let header = lines[idx];
            let id_start = header.find("Id").unwrap_or(0);
            let ver_start = header.find("Version").unwrap_or(id_start);
            let avail_start = header.find("Available");
            let src_start = header.find("Source");

            for line in lines.iter().skip(idx + 1) {
                let trimmed = line.trim();
                if trimmed.is_empty() || trimmed.starts_with('-') {
                    continue;
                }
                if line.len() <= id_start {
                    continue;
                }

                let name = line[..id_start].trim().to_string();
                let id = if line.len() >= ver_start {
                    line[id_start..ver_start].trim().to_string()
                } else {
                    line[id_start..].trim().to_string()
                };

                let mut version = String::new();
                let mut available = None;
                let mut source = "winget".to_string();

                if let Some(a_start) = avail_start {
                    if line.len() >= a_start {
                        version = line[ver_start..a_start].trim().to_string();
                        if let Some(s_start) = src_start {
                            if line.len() >= s_start {
                                let av = line[a_start..s_start].trim().to_string();
                                if !av.is_empty() {
                                    available = Some(av);
                                }
                                let sc = line[s_start..].trim().to_string();
                                if !sc.is_empty() {
                                    source = sc;
                                }
                            } else {
                                let av = line[a_start..].trim().to_string();
                                if !av.is_empty() {
                                    available = Some(av);
                                }
                            }
                        }
                    } else if line.len() >= ver_start {
                        version = line[ver_start..].trim().to_string();
                    }
                } else if let Some(s_start) = src_start {
                    if line.len() >= s_start {
                        version = line[ver_start..s_start].trim().to_string();
                        let sc = line[s_start..].trim().to_string();
                        if !sc.is_empty() {
                            source = sc;
                        }
                    } else if line.len() >= ver_start {
                        version = line[ver_start..].trim().to_string();
                    }
                } else if line.len() >= ver_start {
                    version = line[ver_start..].trim().to_string();
                }

                if !name.is_empty() && (!id.is_empty() || !version.is_empty()) {
                    let final_source = if source.is_empty() { "winget".to_string() } else { source };
                    if final_source.eq_ignore_ascii_case("winget") {
                        installed.push(InstalledItem {
                            name: name.clone(),
                            id: if id.is_empty() { name } else { id },
                            version: if version.is_empty() { "Installed".to_string() } else { version },
                            available,
                            source: "winget".to_string(),
                        });
                    }
                }
            }
        }

        Ok(installed)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Search for packages asynchronously using winget search
#[tauri::command]
async fn search_winget_packages(query: String, count: Option<u32>) -> Result<Vec<SearchResultItem>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let trimmed_query = query.trim();
        if trimmed_query.is_empty() {
            return Ok(Vec::new());
        }

        let mut cmd = Command::new("winget");
        let count_str = count.unwrap_or(20).to_string();
        cmd.args(["search", trimmed_query, "--accept-source-agreements", "--count", &count_str]);
        cmd.stdin(Stdio::null());
        configure_silent_command(&mut cmd);

        let output = cmd.output().map_err(|e| e.to_string())?;
        let stdout = String::from_utf8_lossy(&output.stdout);

        let mut results = Vec::new();
        let lines: Vec<&str> = stdout.lines().collect();
        let mut header_idx = None;

        for (idx, line) in lines.iter().enumerate() {
            if line.contains("Name") && line.contains("Id") && line.contains("Version") {
                header_idx = Some(idx);
                break;
            }
        }

        if let Some(idx) = header_idx {
            let header = lines[idx];
            let id_start = header.find("Id").unwrap_or(0);
            let ver_start = header.find("Version").unwrap_or(id_start);
            let match_start = header.find("Match");
            let src_start = header.find("Source").unwrap_or(ver_start);

            for line in lines.iter().skip(idx + 1) {
                let trimmed = line.trim();
                if trimmed.is_empty()
                    || trimmed.starts_with('-')
                    || trimmed.starts_with("<additional")
                    || trimmed.starts_with("No package found")
                {
                    continue;
                }
                if line.len() <= id_start {
                    continue;
                }

                let name = line[..id_start].trim().to_string();
                let mut id = String::new();
                let mut version = String::new();
                let mut match_field = None;
                let mut source = String::new();

                if ver_start > id_start && line.len() >= id_start {
                    let end = std::cmp::min(line.len(), ver_start);
                    id = line[id_start..end].trim().to_string();
                }

                if let Some(m_start) = match_start {
                    if m_start > ver_start {
                        if line.len() >= ver_start {
                            let end = std::cmp::min(line.len(), m_start);
                            version = line[ver_start..end].trim().to_string();
                        }
                        if src_start > m_start && line.len() >= m_start {
                            let end = std::cmp::min(line.len(), src_start);
                            let m_text = line[m_start..end].trim();
                            if !m_text.is_empty() {
                                match_field = Some(m_text.to_string());
                            }
                            if line.len() >= src_start {
                                source = line[src_start..].trim().to_string();
                            }
                        } else if line.len() >= m_start {
                            let m_text = line[m_start..].trim();
                            if !m_text.is_empty() {
                                match_field = Some(m_text.to_string());
                            }
                        }
                    }
                } else if src_start > ver_start {
                    if line.len() >= ver_start {
                        let end = std::cmp::min(line.len(), src_start);
                        version = line[ver_start..end].trim().to_string();
                    }
                    if line.len() >= src_start {
                        source = line[src_start..].trim().to_string();
                    }
                } else if line.len() >= ver_start {
                    version = line[ver_start..].trim().to_string();
                }

                if !name.is_empty() && !id.is_empty() {
                    results.push(SearchResultItem {
                        name,
                        id,
                        version: if version.is_empty() { "Latest".to_string() } else { version },
                        match_field,
                        source: if source.is_empty() { "winget".to_string() } else { source },
                    });
                }
            }
        }

        Ok(results)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Run winget install or upgrade command asynchronously with real-time log event streaming
#[tauri::command]
async fn execute_winget_stream(
    app: AppHandle,
    operation_type: String,
    package_id: String,
    source: Option<String>,
    silent: bool,
    accept_agreements: bool,
    force: bool,
    include_unknown: bool,
    close_conflicts: bool,
    override_args: Option<String>,
) -> Result<CommandResult, String> {
    let state = app.state::<AppProcessState>();
    let active_pid = state.active_pid.clone();

    tauri::async_runtime::spawn_blocking(move || {
        // Check and close conflicting processes if requested
        if close_conflicts && cfg!(target_os = "windows") {
            let lower = package_id.to_lowercase();
            if lower.contains("epicgames") {
                let _ = kill_conflicting_process_internal("EpicGamesLauncher.exe");
                let _ = kill_conflicting_process_internal("EpicWebHelper.exe");
                let _ = app.emit("winget-log", LogPayload {
                    line: "Closed conflicting background process (EpicGamesLauncher.exe).".to_string(),
                    level: "INFO".to_string(),
                });
            } else if lower.contains("ffmpeg") {
                let _ = kill_conflicting_process_internal("ffmpeg.exe");
                let _ = app.emit("winget-log", LogPayload {
                    line: "Closed conflicting process (ffmpeg.exe).".to_string(),
                    level: "INFO".to_string(),
                });
            }
        }

        let mut args = vec![operation_type, "--id".to_string(), package_id.clone()];
        if silent {
            args.push("--silent".to_string());
        }
        if accept_agreements {
            args.push("--accept-package-agreements".to_string());
            args.push("--accept-source-agreements".to_string());
        }
        if force {
            args.push("--force".to_string());
        }
        if include_unknown {
            args.push("--include-unknown".to_string());
        }
        if let Some(src) = source {
            if !src.is_empty() && src != "winget" {
                args.push("--source".to_string());
                args.push(src);
            }
        }
        if let Some(over) = override_args {
            if !over.trim().is_empty() {
                args.push("--override".to_string());
                args.push(over);
            }
        }

        let _ = app.emit("winget-log", LogPayload {
            line: format!("Executing native command: winget {}", args.join(" ")),
            level: "INFO".to_string(),
        });

        let mut cmd = Command::new("winget");
        cmd.args(&args);
        cmd.stdin(Stdio::null());
        cmd.stdout(Stdio::piped());
        cmd.stderr(Stdio::piped());
        configure_silent_command(&mut cmd);

        let mut child = match cmd.spawn() {
            Ok(c) => c,
            Err(e) => {
                return CommandResult {
                    success: false,
                    exit_code: 1,
                    message: Some(format!("Failed to spawn winget: {}", e)),
                };
            }
        };

        let child_pid = child.id();
        if let Ok(mut guard) = active_pid.lock() {
            *guard = Some(child_pid);
        }

        let mut stdout_handle = None;
        if let Some(stdout) = child.stdout.take() {
            let app_handle = app.clone();
            stdout_handle = Some(std::thread::spawn(move || {
                let reader = BufReader::new(stdout);
                for line in reader.lines().flatten() {
                    let trimmed = line.trim();
                    if !trimmed.is_empty() {
                        let _ = app_handle.emit("winget-log", LogPayload {
                            line: trimmed.to_string(),
                            level: "INFO".to_string(),
                        });
                    }
                }
            }));
        }

        let mut stderr_handle = None;
        if let Some(stderr) = child.stderr.take() {
            let app_handle = app.clone();
            stderr_handle = Some(std::thread::spawn(move || {
                let reader = BufReader::new(stderr);
                for line in reader.lines().flatten() {
                    let trimmed = line.trim();
                    if !trimmed.is_empty() {
                        let _ = app_handle.emit("winget-log", LogPayload {
                            line: trimmed.to_string(),
                            level: "WARNING".to_string(),
                        });
                    }
                }
            }));
        }

        let result = match child.wait() {
            Ok(status) => {
                let code = status.code().unwrap_or(0);
                CommandResult {
                    success: status.success(),
                    exit_code: code,
                    message: None,
                }
            }
            Err(e) => CommandResult {
                success: false,
                exit_code: 1,
                message: Some(e.to_string()),
            },
        };

        if let Some(h) = stdout_handle {
            let _ = h.join();
        }
        if let Some(h) = stderr_handle {
            let _ = h.join();
        }

        if let Ok(mut guard) = active_pid.lock() {
            *guard = None;
        }

        result
    })
    .await
    .map_err(|e| e.to_string())
}

pub fn run() {
    tauri::Builder::default()
        .manage(AppProcessState::default())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                if let Some(icon) = app.default_window_icon().cloned() {
                    let _ = window.set_icon(icon);
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            check_system_status,
            relaunch_as_admin,
            scan_winget_updates,
            list_winget_pins,
            pin_winget_package,
            unpin_winget_package,
            scan_winget_installed,
            search_winget_packages,
            execute_winget_stream,
            kill_conflicting_process,
            cancel_winget_execution
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
