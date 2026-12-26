import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Activity,
  Play,
  Square,
  RefreshCw,
  Search,
  Trash2,
  Copy,
  Download,
  Check,
  Plus,
  FolderPlus,
  Code,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { useWorkspace } from '@/hooks/useWorkspace';
import { useToast } from '@/hooks/useToast';
import { useConfirm } from '@/hooks/useConfirm';
import { sseManager } from '@/services/api/sseManager';
import { interpolateVariables } from '@/services/api/environmentService';
import type { SseConnection, SseEventItem, SseConnectionStatus } from '@/types/api';

export const SseView: React.FC = () => {
  const {
    sseConnections,
    addSseConnection,
    updateSseConnection,
    deleteSseConnection,
    activeEnvironment,
  } = useWorkspace();
  const { showToast } = useToast();
  const confirm = useConfirm();

  // Active connection selection
  const [selectedConnId, setSelectedConnId] = useState<string>(() => {
    return sseConnections[0]?.id || '';
  });

  const activeConn = useMemo(() => {
    return sseConnections.find((c) => c.id === selectedConnId) || sseConnections[0];
  }, [sseConnections, selectedConnId]);

  // Working state
  const [url, setUrl] = useState(activeConn?.url || 'https://stream.wikimedia.org/v2/stream/page-create');
  const [name, setName] = useState(activeConn?.name || 'Event stream');
  const [customEventsInput, setCustomEventsInput] = useState('');

  // Live state
  const [status, setStatus] = useState<SseConnectionStatus>('disconnected');
  const [events, setEvents] = useState<SseEventItem[]>(() => activeConn?.events || []);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [eventFilter, setEventFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'pretty' | 'raw'>('pretty');
  const [hasCopied, setHasCopied] = useState(false);

  const streamListRef = useRef<HTMLDivElement | null>(null);

  const loadConn = (target: SseConnection) => {
    sseManager.disconnect();
    setSelectedConnId(target.id);
    setUrl(target.url);
    setName(target.name);
    setEvents(target.events || []);
    setSelectedEventId(null);
  };

  const handleSelectConn = (id: string) => {
    const target = sseConnections.find((c) => c.id === id);
    if (target) loadConn(target);
  };

  // Subscribe to SSE Manager updates
  useEffect(() => {
    const unsubEvent = sseManager.onEvent((ev: SseEventItem) => {
      setEvents((prev) => [...prev, ev].slice(-500));
    });

    const unsubStatus = sseManager.onStatusChange((st: SseConnectionStatus) => {
      setStatus(st);
    });

    return () => {
      unsubEvent();
      unsubStatus();
      sseManager.disconnect(); // Leaving the page closes the stream
    };
  }, []);

  // Auto-scroll stream
  useEffect(() => {
    const list = streamListRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [events.length]);

  const handleConnect = useCallback(() => {
    if (status === 'connected' || status === 'connecting') {
      sseManager.disconnect();
      setStatus('disconnected');
      return;
    }

    const envVars = activeEnvironment?.variables;
    const finalUrl = interpolateVariables(url, envVars);

    const customEventList = customEventsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      sseManager.connect(finalUrl, customEventList);
    } catch (err: any) {
      showToast(err.message || 'Failed to start SSE stream', 'error', 3000);
    }
  }, [status, url, activeEnvironment, customEventsInput, showToast]);

  const handleSaveConnection = () => {
    if (activeConn) {
      updateSseConnection(activeConn.id, {
        name,
        url,
        events,
      });
      showToast('SSE connection saved to workspace', 'success', 2000);
    }
  };

  const handleCreateNewConnection = () => {
    const created = addSseConnection({
      name: 'New SSE Stream',
      url: 'https://stream.wikimedia.org/v2/stream/page-create',
      headers: [],
      events: [],
    });
    loadConn(created);
    showToast('New SSE stream created', 'info', 2000);
  };

  const handleDeleteConnection = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (sseConnections.length <= 1) {
      showToast('Cannot delete the only connection', 'warning', 2000);
      return;
    }
    if (!confirm('Delete this event stream?')) return;
    deleteSseConnection(id);
    const remaining = sseConnections.filter((c) => c.id !== id);
    if (remaining.length > 0) {
      handleSelectConn(remaining[0].id);
    }
    showToast('SSE stream preset deleted', 'info', 2000);
  };

  const handleClearEvents = () => {
    setEvents([]);
    setSelectedEventId(null);
    showToast('Event stream cleared', 'info', 1500);
  };

  // Distinct event types
  const distinctEventTypes = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => set.add(e.event));
    return Array.from(set);
  }, [events]);

  // Filtered events
  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (eventFilter !== 'all' && ev.event !== eventFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return ev.data.toLowerCase().includes(q) || ev.event.toLowerCase().includes(q);
      }
      return true;
    });
  }, [events, eventFilter, searchQuery]);

  const selectedEvent = useMemo(() => {
    return events.find((e) => e.id === selectedEventId) || null;
  }, [events, selectedEventId]);

  const prettyEventData = useMemo(() => {
    if (!selectedEvent) return '';
    try {
      const parsed = JSON.parse(selectedEvent.data);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return selectedEvent.data;
    }
  }, [selectedEvent]);

  const handleCopyEvent = () => {
    if (!selectedEvent) return;
    navigator.clipboard.writeText(prettyEventData);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
    showToast('Event payload copied', 'success', 1500);
  };

  const handleDownloadEvents = () => {
    if (events.length === 0) return;
    const json = JSON.stringify(events, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `sse-events-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(blobUrl);
    showToast('SSE events log downloaded', 'success', 1500);
  };

  const getStatusColor = (st: SseConnectionStatus) => {
    switch (st) {
      case 'connected':
        return 'var(--success)';
      case 'connecting':
        return 'var(--warning)';
      case 'error':
        return 'var(--danger)';
      default:
        return 'var(--text-muted)';
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
        overflow: 'hidden',
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 14,
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderBottom: '1px dashed transparent',
                  padding: '1px 2px',
                }}
                onFocus={(e) => (e.target.style.borderBottom = '1px dashed var(--accent)')}
                onBlur={(e) => (e.target.style.borderBottom = '1px dashed transparent')}
                title="Click to rename stream"
              />
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 13,
                  fontWeight: 600,
                  backgroundColor: 'var(--bg-sunken)',
                  border: `1px solid ${getStatusColor(status)}`,
                  color: getStatusColor(status),
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    backgroundColor: getStatusColor(status),
                  }}
                />
                {status}
              </span>
            </div>
          </div>
        </div>

        {/* Presets dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select
            aria-label="Saved connection"
            value={selectedConnId}
            onChange={(e) => handleSelectConn(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-input)',
              color: 'var(--text-primary)',
              fontSize: 13,
            }}
          >
            {sseConnections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleCreateNewConnection}
            className="btn btn-secondary"
          >
            <Plus size={16} /> New
          </button>
          <button
            onClick={handleSaveConnection}
            className="btn btn-secondary"
          >
            <FolderPlus size={16} /> Save
          </button>
          {sseConnections.length > 1 && (
            <button
              aria-label="Delete this connection"
              onClick={(e) => handleDeleteConnection(selectedConnId, e)}
              className="btn btn-danger"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {/* URL Connection Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          paddingBottom: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flex: 1,
            backgroundColor: 'var(--bg-input)',
            border: '1px solid var(--border-input)',
            borderRadius: 'var(--radius-md)',
            padding: '2px 12px',
          }}
        >
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              fontFamily: 'var(--font-mono)',
              color: 'var(--success)',
              marginRight: 8,
            }}
          >
            GET
          </span>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-label="Event stream URL"
            placeholder="https://your-api.com/sse/feed or {{sse_url}}"
            style={{
              flex: 1,
              backgroundColor: 'transparent',
              border: 'none',
              fontFamily: 'var(--font-mono)',
              fontSize: 13,
              color: 'var(--text-primary)',
              padding: '6px 0',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConnect();
            }}
          />
        </div>

        {status === 'connected' ? (
          <button
            onClick={handleConnect}
            className="btn btn-danger"
          >
            <Square size={16} /> Disconnect
          </button>
        ) : (
          <button
            onClick={handleConnect}
            disabled={status === 'connecting'}
            className="btn btn-primary"
          >
            {status === 'connecting' ? (
              <>
                <RefreshCw size={16} className="animate-spin" /> Connecting...
              </>
            ) : (
              <>
                <Play size={16} /> Connect Stream
              </>
            )}
          </button>
        )}
      </div>

      {/* Custom Named Events Hint Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 20px',
          backgroundColor: 'var(--info-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
          fontSize: 13,
          color: 'var(--text-secondary)',
        }}
      >
        <AlertCircle size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
        <span>
          Browser EventSource connects via GET. Custom event types:
        </span>
        <input
          type="text"
          value={customEventsInput}
          onChange={(e) => setCustomEventsInput(e.target.value)}
          aria-label="Event names, separated by commas"
          placeholder="e.g. price_update, user_joined (comma-separated)"
          style={{
            flex: 1,
            backgroundColor: 'var(--bg-input)',
            border: '1px solid var(--border-input)',
            borderRadius: 'var(--radius-sm)',
            padding: '2px 8px',
            fontSize: 13,
            color: 'var(--text-primary)',
          }}
        />
      </div>

      {/* Main Split Panels */}
      <div
          className="split-panels framed"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)',
          flex: 1,
          overflow: 'hidden',
        }}
      >
        {/* Left: Stream List */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            borderRight: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-input)',
            overflow: 'hidden',
          }}
        >
          {/* Filter Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              <button
                onClick={() => setEventFilter('all')}
                className={`btn btn-sm ${eventFilter === 'all' ? 'btn-on' : 'btn-subtle'}`}
              >
                All ({events.length})
              </button>
              {distinctEventTypes.map((et) => (
                <button
                  key={et}
                  onClick={() => setEventFilter(et)}
                  className={`btn btn-sm ${eventFilter === et ? 'btn-on' : 'btn-subtle'}`}
                >
                  {et}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: 'var(--bg-input)',
                  padding: '2px 6px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-input)',
                }}
              >
                <Search size={16} style={{ color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  aria-label="Filter events"
                  placeholder="Filter events..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    border: 'none',
                    fontSize: 13,
                    backgroundColor: 'transparent',
                    color: 'var(--text-primary)',
                    width: 120,
                    padding: '3px 2px',
                  }}
                />
              </div>
              <button
                onClick={handleDownloadEvents}
                disabled={events.length === 0}
                className="btn-icon"
                title="Download JSON Event Log"
              >
                <Download size={16} />
              </button>
              <button
                onClick={handleClearEvents}
                disabled={events.length === 0}
                className="btn-icon"
                title="Clear Event Stream"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          {/* Events Log List */}
          <div
            ref={streamListRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            {filteredEvents.length === 0 ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: 'var(--text-muted)',
                  fontSize: 13,
                  gap: 8,
                }}
              >
                <Activity size={28} style={{ opacity: 0.4 }} />
                <span>No SSE events received yet</span>
                <span style={{ fontSize: 13 }}>Click "Connect Stream" to establish an EventSource connection</span>
              </div>
            ) : (
              filteredEvents.map((ev) => {
                const isSelected = ev.id === selectedEventId;
                const isErr = ev.event === 'error';

                return (
                  <button
                    type="button"
                    className="row-button"
                    key={ev.id}
                    onClick={() => setSelectedEventId(ev.id)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: isSelected ? 'var(--bg-surface-hover)' : 'transparent',
                      cursor: 'pointer',
                      fontSize: 13,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            padding: '1px 6px',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: isErr
                              ? 'var(--danger-subtle)'
                              : 'var(--success-subtle)',
                            color: isErr ? 'var(--danger)' : 'var(--success)',
                          }}
                        >
                          {ev.event}
                        </span>
                        {ev.eventId && (
                          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                            id: {ev.eventId}
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        {ev.timestamp.split('T')[1]?.substring(0, 8)}
                      </span>
                    </div>

                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 13,
                        color: isErr ? 'var(--danger)' : 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {ev.data}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Selected Event Inspector */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: 'var(--bg-surface)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 600 }}>Event Payload</div>
            {selectedEvent && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  onClick={() => setViewMode(viewMode === 'pretty' ? 'raw' : 'pretty')}
                  className="btn btn-subtle btn-sm"
                >
                  {viewMode === 'pretty' ? <FileText size={16} /> : <Code size={16} />}
                  {viewMode === 'pretty' ? 'Raw View' : 'Pretty JSON'}
                </button>
                <button
                  onClick={handleCopyEvent}
                  className="btn btn-subtle btn-sm"
                >
                  {hasCopied ? <Check size={16} color="var(--success)" /> : <Copy size={16} />}
                  {hasCopied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 12, backgroundColor: 'var(--bg-input)' }}>
            {selectedEvent ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, height: '100%' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 8,
                    padding: '6px 8px',
                    backgroundColor: 'var(--bg-surface)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 13,
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Event: </span>
                    <strong>{selectedEvent.event}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Event ID: </span>
                    <strong>{selectedEvent.eventId || 'None'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Time: </span>
                    <strong>{selectedEvent.timestamp.split('T')[1]?.substring(0, 8)}</strong>
                  </div>
                </div>

                <pre
                 
                  style={{
                    flex: 1,
                    margin: 0,
                    padding: 12,
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 13,
                    color: 'var(--text-primary)',
                    overflowX: 'auto',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {viewMode === 'pretty' ? prettyEventData : selectedEvent.data}
                </pre>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: 'var(--text-muted)',
                  fontSize: 13,
                }}
              >
                Select an SSE event from the stream list to inspect its contents
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
