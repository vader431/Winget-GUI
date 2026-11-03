import React, { useRef, useEffect, useState } from 'react';
import { LogEntry } from '../types';
import { Copy, Trash2, Download, ArrowDown, Check } from 'lucide-react';

interface LogViewerProps {
  logs: LogEntry[];
  onClearLogs: () => void;
}

export const LogViewer: React.FC<LogViewerProps> = ({ logs, onClearLogs }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const handleCopyLogs = async () => {
    const text = logs
      .map((l) => `[${l.timestamp}] ${l.message}${l.details ? '\n' + l.details.map((d) => `  ${d}`).join('\n') : ''}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleDownloadLogs = () => {
    const text = logs
      .map((l) => `[${l.timestamp}] ${l.message}${l.details ? '\n' + l.details.map((d) => `  ${d}`).join('\n') : ''}`)
      .join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `winget-installer-log-${new Date().toISOString().slice(0, 10)}.log`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getLevelColor = (level: LogEntry['level']) => {
    switch (level) {
      case 'SUCCESS':
        return 'text-emerald-400';
      case 'WARNING':
        return 'text-amber-400';
      case 'ERROR':
        return 'text-rose-400 font-medium';
      case 'DRYRUN':
        return 'text-sky-400';
      default:
        return 'text-slate-300';
    }
  };

  return (
    <div className="flex flex-col h-full max-h-full overflow-hidden bg-slate-950 rounded-xl border border-slate-800 shadow-xl">
      {/* Log Header */}
      <div className="px-3.5 py-2 shrink-0 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300 font-sans">
            Log Output
          </span>
          <span className="text-[11px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
            {logs.length} lines
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`p-1 rounded text-xs transition cursor-pointer ${
              autoScroll ? 'text-sky-400 bg-sky-950/40' : 'text-slate-500 hover:text-slate-300'
            }`}
            title={autoScroll ? 'Auto-scroll enabled' : 'Auto-scroll disabled'}
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleCopyLogs}
            className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
            title="Copy log to clipboard"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={handleDownloadLogs}
            className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
            title="Download log file (.log)"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onClearLogs}
            className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition cursor-pointer"
            title="Clear log box"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Log Content */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 p-3 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-1 select-text bg-slate-950/95"
      >
        {logs.length === 0 ? (
          <div className="text-slate-600 italic select-none">Application log ready. Output will appear here...</div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="break-all whitespace-pre-wrap">
              <span className="text-slate-600 select-none">[{log.timestamp}] </span>
              <span className={getLevelColor(log.level)}>{log.message}</span>
              {log.details && log.details.length > 0 && (
                <div className="pl-4 text-slate-400 border-l border-slate-800/80 my-0.5 space-y-0.5">
                  {log.details.map((detail, idx) => (
                    <div key={idx}>{detail}</div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
