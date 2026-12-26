import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, RotateCcw, Copy, Download, Upload, Check, ChevronDown, ChevronRight, Braces } from 'lucide-react';
import { useWorkspace, useToast, useConfirm } from '@/hooks';
import { ToolLayout } from '../common/ToolLayout';
import type { LogLevel } from '../../types/logs';
import {
  filterLogs,
  exportLogsToTxt,
  exportLogsToJson,
  exportLogsToCsv,
  parseLogLine,
} from '../../services/logs/logService';
import './logs.css';

const ALL_LEVELS: LogLevel[] = ['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'];

export const LogViewer: React.FC = () => {
  const { logEntries, addLogEntries, clearLogs } = useWorkspace();
  const { showToast } = useToast();
  const confirm = useConfirm();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevels, setSelectedLevels] = useState<Set<LogLevel>>(new Set(ALL_LEVELS));
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [timeRange, setTimeRange] = useState<'all' | '15m' | '1h' | '24h'>('all');
  const [showJsonFormatted, setShowJsonFormatted] = useState(true);
  const [expandedJsonLogs, setExpandedJsonLogs] = useState<Record<string, boolean>>({});
  const [isFollowing, setIsFollowing] = useState(true);
  const [copied, setCopied] = useState(false);

  const listRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Available unique sources
  const availableSources = useMemo(() => {
    const set = new Set(logEntries.map((l) => l.source));
    return Array.from(set).sort();
  }, [logEntries]);

  // Filtered log entries
  const filtered = useMemo(() => {
    return filterLogs(logEntries, {
      searchQuery,
      levels: Array.from(selectedLevels),
      sources: selectedSource === 'all' ? [] : [selectedSource],
      caseSensitive,
      timeRange,
    });
  }, [logEntries, searchQuery, selectedLevels, selectedSource, caseSensitive, timeRange]);

  // Auto-scroll when following
  useEffect(() => {
    const list = listRef.current;
    if (isFollowing && list) list.scrollTop = list.scrollHeight;
  }, [filtered, isFollowing]);

  const toggleLevel = (lvl: LogLevel) => {
    setSelectedLevels((prev) => {
      const next = new Set(prev);
      if (next.has(lvl)) {
        if (next.size > 1) next.delete(lvl);
      } else {
        next.add(lvl);
      }
      return next;
    });
  };

  const toggleJsonExpand = (id: string) => {
    setExpandedJsonLogs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyLogs = () => {
    const text = exportLogsToTxt(filtered);
    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast(`Copied ${filtered.length} logs to clipboard`, 'info');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportTxt = () => {
    const text = exportLogsToTxt(filtered);
    const blob = new Blob([text], { type: 'text/plain' });
    downloadBlob(blob, 'devdesk-logs.txt');
    showToast('Exported logs as TXT', 'info');
  };

  const handleExportJson = () => {
    const text = exportLogsToJson(filtered);
    const blob = new Blob([text], { type: 'application/json' });
    downloadBlob(blob, 'devdesk-logs.json');
    showToast('Exported logs as JSON', 'info');
  };

  const handleExportCsv = () => {
    const text = exportLogsToCsv(filtered);
    const blob = new Blob([text], { type: 'text/csv' });
    downloadBlob(blob, 'devdesk-logs.csv');
    showToast('Exported logs as CSV', 'info');
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;
      const lines = content.split('\n').filter((l) => l.trim());
      addLogEntries(lines.map((l) => parseLogLine(l, file.name.replace(/\.[^/.]+$/, ''))));
      showToast(`Imported ${lines.length} log lines from ${file.name}`, 'info');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <ToolLayout
      toolId="log-viewer"
      title="Log Viewer"
      description="Open a log file, then search and filter it. The last 1,000 lines are kept."
    >
    <div className="log-viewer">
      {/* Header */}
      <div className="log-viewer-header">
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Showing {filtered.length} of {logEntries.length} lines
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            className={`btn btn-sm ${isFollowing ? 'btn-on' : 'btn-secondary'}`}
            aria-pressed={isFollowing}
            onClick={() => setIsFollowing(!isFollowing)}
          >
            Follow: {isFollowing ? 'ON' : 'OFF'}
          </button>

          <button
            className="btn btn-sm btn-subtle"
            onClick={() => fileInputRef.current?.click()}
            title="Import log file"
          >
            <Upload size={16} />
            Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".log,.txt,.json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />

          <button className="btn btn-sm btn-subtle" onClick={handleCopyLogs}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            Copy
          </button>

          <button className="btn btn-sm btn-subtle" onClick={handleExportTxt} title="Export TXT">
            <Download size={16} />
            TXT
          </button>
          <button className="btn btn-sm btn-subtle" onClick={handleExportJson} title="Export JSON">
            <Download size={16} />
            JSON
          </button>
          <button className="btn btn-sm btn-subtle" onClick={handleExportCsv} title="Export CSV">
            <Download size={16} />
            CSV
          </button>

          <button
            className="btn btn-sm btn-danger"
            onClick={() => {
              if (!confirm('Clear all log lines?')) return;
              clearLogs();
              showToast('Logs buffer cleared', 'info');
            }}
          >
            <RotateCcw size={16} />
            Clear
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="log-filter-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            type="text"
            className="log-search-input"
            aria-label="Search logs message, raw"
            placeholder="Search logs message, raw..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {ALL_LEVELS.map((lvl) => {
            const isActive = selectedLevels.has(lvl);
            return (
              <button
                key={lvl}
                type="button"
                aria-pressed={isActive}
                className={`log-level-pill ${lvl} ${isActive ? 'active' : ''}`}
                onClick={() => toggleLevel(lvl)}
              >
                {lvl}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 13 }}>
          <span style={{ color: 'var(--text-muted)' }}>Source:</span>
          <select
            aria-label="Source"
            value={selectedSource}
            onChange={(e) => setSelectedSource(e.target.value)}
          >
            <option value="all">All Sources</option>
            {availableSources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 13 }}>
          <span style={{ color: 'var(--text-muted)' }}>Time:</span>
          <select
            aria-label="Time"
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as typeof timeRange)}
          >
            <option value="all">All Time</option>
            <option value="15m">Last 15 min</option>
            <option value="1h">Last 1 hour</option>
            <option value="24h">Last 24 hours</option>
          </select>
        </div>

        <button
          className={`btn btn-sm ${showJsonFormatted ? 'btn-on' : 'btn-secondary'}`}
          aria-pressed={showJsonFormatted}
          onClick={() => setShowJsonFormatted(!showJsonFormatted)}
        >
          <Braces size={16} />
          JSON Formatted: {showJsonFormatted ? 'ON' : 'OFF'}
        </button>

        <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={caseSensitive}
            onChange={(e) => setCaseSensitive(e.target.checked)}
          />
          Match Case
        </label>
      </div>

      {/* Log Output Stream */}
      <div className="log-stream-list" ref={listRef}>
        {logEntries.length === 0 && (
          <p style={{ color: 'var(--text-muted)', margin: 'auto' }}>No log lines yet. Choose Import to open a .log, .txt or .json file.</p>
        )}
        {filtered.map((log) => {
          const isJson = Boolean(log.data);
          const isExpanded = Boolean(expandedJsonLogs[log.id]);

          return (
            <div key={log.id} className="log-row">
              <span className="log-col-time">
                {new Date(log.timestamp).toLocaleTimeString(undefined, {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  fractionalSecondDigits: 3,
                })}
              </span>

              <span className={`log-col-level ${log.level}`}>{log.level}</span>

              <span className="log-col-source" title={log.source}>
                [{log.source}]
              </span>

              <div className="log-col-msg">
                <div>
                  {isJson && showJsonFormatted && (
                    <button
                      aria-label={isExpanded ? 'Hide details' : 'Show details'}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--info)',
                        cursor: 'pointer',
                        padding: 0,
                        marginRight: '6px',
                        verticalAlign: 'middle',
                      }}
                      onClick={() => toggleJsonExpand(log.id)}
                    >
                      {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>
                  )}
                  {log.message}
                </div>

                {isJson && showJsonFormatted && isExpanded && log.data && (
                  <div className="log-json-tree">
                    <pre style={{ margin: 0, color: 'var(--text-muted)' }}>
                      {JSON.stringify(log.data, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </ToolLayout>
  );
};
