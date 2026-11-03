import { PackageCategory, PackageSource } from '../types';

export interface PackageSuggestion {
  id: string;
  name: string;
  source?: PackageSource;
  category: PackageCategory;
  description: string;
}

export const POPULAR_PACKAGE_SUGGESTIONS: PackageSuggestion[] = [
  // Development & AI
  { id: 'Microsoft.WindowsTerminal', name: 'Windows Terminal', category: 'Development & AI', description: 'Modern, fast, and powerful terminal for command-line users' },
  { id: 'Docker.DockerDesktop', name: 'Docker Desktop', category: 'Development & AI', description: 'Container development and virtualization engine' },
  { id: 'Postman.Postman', name: 'Postman', category: 'Development & AI', description: 'API development and testing platform' },
  { id: 'OpenJS.NodeJS.LTS', name: 'Node.js (LTS)', category: 'Development & AI', description: 'JavaScript runtime built on Chrome V8 engine' },
  { id: 'Python.Python.3.12', name: 'Python 3.12', category: 'Development & AI', description: 'Interpreted, high-level, general-purpose programming language' },
  { id: 'Rustlang.Rustup', name: 'Rustup', category: 'Development & AI', description: 'The Rust toolchain installer and manager' },
  { id: 'GoLang.Go', name: 'Go Programming Language', category: 'Development & AI', description: 'Open source programming language by Google' },
  { id: 'Neovim.Neovim', name: 'Neovim', category: 'Development & AI', description: 'Vim-fork focused on extensibility and usability' },
  { id: 'Obsidian.Obsidian', name: 'Obsidian', category: 'Development & AI', description: 'Knowledge base and note-taking markdown app' },
  { id: 'Kong.Insomnia', name: 'Insomnia REST Client', category: 'Development & AI', description: 'Design and test GraphQL and REST APIs' },
  { id: 'dbeaver.dbeaver', name: 'DBeaver Community', category: 'Development & AI', description: 'Free multi-platform database management tool' },
  { id: 'Google.AndroidStudio', name: 'Android Studio', category: 'Development & AI', description: 'Official IDE for Android application development' },
  { id: 'JetBrains.IntelliJIDEA.Community', name: 'IntelliJ IDEA Community', category: 'Development & AI', description: 'Capable Java and Kotlin IDE' },
  { id: 'JetBrains.PyCharm.Community', name: 'PyCharm Community', category: 'Development & AI', description: 'Python IDE for professional developers' },

  // Browsers & Internet
  { id: 'Brave.Brave', name: 'Brave Browser', category: 'Browsers & Internet', description: 'Privacy-focused web browser blocking trackers' },
  { id: 'Opera.OperaGX', name: 'Opera GX', category: 'Browsers & Internet', description: 'Gaming browser with CPU and RAM limiters' },
  { id: 'Discord.Discord', name: 'Discord', category: 'Browsers & Internet', description: 'Voice, video, and text communication service' },
  { id: 'SlackTechnologies.Slack', name: 'Slack', category: 'Browsers & Internet', description: 'Team collaboration and messaging hub' },
  { id: 'Zoom.Zoom', name: 'Zoom Workplace', category: 'Browsers & Internet', description: 'Video conferencing and team collaboration' },
  { id: 'Telegram.TelegramDesktop', name: 'Telegram Desktop', category: 'Browsers & Internet', description: 'Fast and secure desktop messaging app' },
  { id: '9NKSQGP7F2NH', name: 'WhatsApp', source: 'msstore', category: 'Browsers & Internet', description: 'WhatsApp desktop messaging for Windows' },
  { id: 'TorProject.TorBrowser', name: 'Tor Browser', category: 'Browsers & Internet', description: 'Anonymity online and uncensored internet access' },
  { id: 'Microsoft.Edge', name: 'Microsoft Edge', category: 'Browsers & Internet', description: 'Fast and secure browser powered by Chromium' },

  // System Utilities
  { id: 'Bitwarden.Bitwarden', name: 'Bitwarden', category: 'System Utilities', description: 'Open-source password manager' },
  { id: 'AgileBits.1Password', name: '1Password', category: 'System Utilities', description: 'Password manager and secure digital wallet' },
  { id: 'Rufus.Rufus', name: 'Rufus', category: 'System Utilities', description: 'Create bootable USB drives simply and quickly' },
  { id: 'WiresharkFoundation.Wireshark', name: 'Wireshark', category: 'System Utilities', description: 'Network protocol analyzer' },
  { id: 'AutoHotkey.AutoHotkey', name: 'AutoHotkey', category: 'System Utilities', description: 'Scriptable desktop automation language' },
  { id: 'Balena.Etcher', name: 'balenaEtcher', category: 'System Utilities', description: 'Flash OS images to SD cards & USB drives safely' },
  { id: 'ThomasKoen.GeekUninstaller', name: 'Geek Uninstaller', category: 'System Utilities', description: 'Efficient and deep program uninstaller' },
  { id: 'BleachBit.BleachBit', name: 'BleachBit', category: 'System Utilities', description: 'Clean disk space and protect privacy' },
  { id: 'JAMSoftware.TreeSize.Free', name: 'TreeSize Free', category: 'System Utilities', description: 'Analyze hard disk space usage visually' },
  { id: 'WireGuard.WireGuard', name: 'WireGuard', category: 'System Utilities', description: 'Fast, modern, and secure VPN tunnel' },
  { id: 'AnyDeskSoftwareGmbH.AnyDesk', name: 'AnyDesk', category: 'System Utilities', description: 'Fast remote desktop software' },
  { id: 'TheDocumentFoundation.LibreOffice', name: 'LibreOffice', category: 'System Utilities', description: 'Free and open-source office suite' },
  { id: 'Notion.Notion', name: 'Notion', category: 'System Utilities', description: 'Connected workspace for wiki, docs, and projects' },

  // Media & Creation
  { id: 'VideoLAN.VLC', name: 'VLC media player', category: 'Media & Creation', description: 'Free and open-source cross-platform multimedia player' },
  { id: 'Spotify.Spotify', name: 'Spotify', category: 'Media & Creation', description: 'Digital music, podcast, and video streaming service' },
  { id: 'OBSProject.OBSStudio', name: 'OBS Studio', category: 'Media & Creation', description: 'Free software for video recording and live streaming' },
  { id: 'BlenderFoundation.Blender', name: 'Blender', category: 'Media & Creation', description: 'Open-source 3D creation suite' },
  { id: 'Figma.Figma', name: 'Figma', category: 'Media & Creation', description: 'Collaborative interface design tool' },
  { id: 'ShareX.ShareX', name: 'ShareX', category: 'Media & Creation', description: 'Screen capture, file sharing and productivity tool' },
  { id: 'Audacity.Audacity', name: 'Audacity', category: 'Media & Creation', description: 'Multi-track audio editor and recorder' },
  { id: 'GIMP.GIMP', name: 'GIMP', category: 'Media & Creation', description: 'GNU Image Manipulation Program' },
  { id: 'KDE.Krita', name: 'Krita', category: 'Media & Creation', description: 'Professional digital painting application' },
  { id: 'Inkscape.Inkscape', name: 'Inkscape', category: 'Media & Creation', description: 'Professional vector graphics software' },
  { id: 'KovidGoyal.Calibre', name: 'Calibre', category: 'Media & Creation', description: 'E-book management and conversion suite' },

  // Gaming & Launchers
  { id: 'HeroicGamesLauncher.HeroicGamesLauncher', name: 'Heroic Games Launcher', category: 'Gaming & Launchers', description: 'Native GOG and Epic Games launcher for PC' },
  { id: 'Unity.UnityHub', name: 'Unity Hub', category: 'Gaming & Launchers', description: 'Management tool for Unity projects and installs' },
  { id: 'Libretro.RetroArch', name: 'RetroArch', category: 'Gaming & Launchers', description: 'Frontend for emulators, game engines and media players' },
  { id: 'MoonlightGameStreamingProject.Moonlight', name: 'Moonlight Game Streaming', category: 'Gaming & Launchers', description: 'Open-source NVIDIA GameStream / Sunshine client' },

  // AI Assistants
  { id: 'Microsoft.Copilot', name: 'Microsoft Copilot', source: 'msstore', category: 'AI Assistants', description: 'Your everyday AI companion from Microsoft' },
  { id: 'Jan.Jan', name: 'Jan AI', category: 'AI Assistants', description: 'Run local LLMs offline on your computer' }
];
