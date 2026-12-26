import React, { useState, useEffect } from 'react';
import { ToolLayout } from '../common/ToolLayout';
import { Play, Pause, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks';
import { formatInZone, isMilliseconds, timestampToDate, zonedToDate, type TimestampUnit } from '@/utils/date';

const LOCAL_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
const ZONES = [...new Set([LOCAL_ZONE, 'UTC', ...Intl.supportedValuesOf('timeZone')])];
const zoneName = (zone: string) => zone.replaceAll('_', ' ');

export const TimestampTool: React.FC = () => {
  const { showToast } = useToast();
  const [currentNow, setCurrentNow] = useState<number>(() => Date.now());
  const [isLive, setIsLive] = useState<boolean>(true);

  // Converter state
  const [timestampInput, setTimestampInput] = useState<string>(() =>
    Math.floor(Date.now() / 1000).toString()
  );
  const [unit, setUnit] = useState<TimestampUnit>('auto');
  const [zone, setZone] = useState(LOCAL_ZONE);
  const [dateInput, setDateInput] = useState<string>(() =>
    // datetime-local works in local time, while toISOString() gives UTC
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  );

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Live timer tick
  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => {
      setCurrentNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [isLive]);

  const copyVal = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    showToast(`Copied ${key}`, 'success', 1500);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const tsDate = timestampToDate(timestampInput, unit);
  const dtDate = zonedToDate(dateInput, zone);

  const getRelativeTime = (d: Date) => {
    const diff = currentNow - d.getTime();
    const absDiff = Math.abs(diff);
    const isPast = diff > 0;
    const minutes = Math.floor(absDiff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return isPast ? 'Just now' : 'In a few seconds';
    if (minutes < 60) return `${minutes}m ${isPast ? 'ago' : 'from now'}`;
    if (hours < 24) return `${hours}h ${isPast ? 'ago' : 'from now'}`;
    return `${days}d ${isPast ? 'ago' : 'from now'}`;
  };

  const currentSec = Math.floor(currentNow / 1000);

  return (
    <ToolLayout
      toolId="timestamp"
      title="Timestamp Converter"
      description="Convert Unix timestamps to dates and back, in any time zone."
      actions={
        <div className="toolbar-group">
          <label className="toolbar-field">
            <span>Time zone</span>
            <select value={zone} onChange={(e) => setZone(e.target.value)}>
              {ZONES.map((name) => (
                <option key={name} value={name}>
                  {zoneName(name)}
                  {name === LOCAL_ZONE && ' (yours)'}
                </option>
              ))}
            </select>
          </label>
          <button
            className={`btn btn-sm ${isLive ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => setIsLive(!isLive)}
          >
            {isLive ? <Pause size={16} /> : <Play size={16} />}
            <span>{isLive ? 'Pause Live Clock' : 'Resume Clock'}</span>
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setTimestampInput(Math.floor(Date.now() / 1000).toString());
              setUnit('auto');
            }}
          >
            Use Current Time
          </button>
        </div>
      }
    >
      {/* Live Current Time Box */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 12,
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '16px',
        }}
      >
        <div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
            Current Unix (Seconds)
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 600, color: 'var(--accent)' }}>
              {currentSec}
            </span>
            <button
              aria-label="Copy seconds"
              className="btn btn-subtle btn-sm"
              onClick={() => copyVal(currentSec.toString(), 'Current Seconds')}
            >
              {copiedKey === 'Current Seconds' ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
        </div>

        <div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
            Current Unix (Milliseconds)
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
              {currentNow}
            </span>
            <button
              aria-label="Copy milliseconds"
              className="btn btn-subtle btn-sm"
              onClick={() => copyVal(currentNow.toString(), 'Current Milliseconds')}
            >
              {copiedKey === 'Current Milliseconds' ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
        </div>

        <div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
            Current ISO 8601
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-secondary)' }}>
              {new Date(currentNow).toISOString()}
            </span>
            <button
              aria-label="Copy ISO 8601"
              className="btn btn-subtle btn-sm"
              onClick={() => copyVal(new Date(currentNow).toISOString(), 'ISO 8601')}
            >
              {copiedKey === 'ISO 8601' ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
        </div>
      </div>

      {/* Two-Way Conversion Section */}
      <div className="tool-split-container">
        {/* Timestamp -> Date Panel */}
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span>Timestamp to date</span>
            <select
              aria-label="Unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as TimestampUnit)}
              style={{ padding: '3px 8px', fontSize: 13 }}
            >
              <option value="auto">Detect the unit</option>
              <option value="s">Seconds</option>
              <option value="ms">Milliseconds</option>
            </select>
          </div>

          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                Unix timestamp, read as {isMilliseconds(Number(timestampInput), unit) ? 'milliseconds' : 'seconds'}:
              </label>
              <input
                aria-label="Unix timestamp"
                type="number"
                value={timestampInput}
                onChange={(e) => setTimestampInput(e.target.value)}
                style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: 14 }}
              />
            </div>

            {tsDate ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  backgroundColor: 'var(--bg-input)',
                  padding: '14px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{zoneName(zone)}:</span>
                  <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                    {formatInZone(tsDate, zone)}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>UTC Time:</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-secondary)' }}>
                    {tsDate.toUTCString()}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>ISO 8601:</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-secondary)' }}>
                    {tsDate.toISOString()}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Relative:</span>
                  <span style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 500 }}>
                    {getRelativeTime(tsDate)}
                  </span>
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--danger)', fontSize: 13 }}>Invalid timestamp value.</div>
            )}
          </div>
        </div>

        {/* Date -> Timestamp Panel */}
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span>Date to timestamp</span>
          </div>

          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                Date and time in {zoneName(zone)}:
              </label>
              <input
                aria-label="Date and time"
                type="datetime-local"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: 13 }}
              />
            </div>

            {dtDate ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  backgroundColor: 'var(--bg-input)',
                  padding: '14px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Seconds:</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <code style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600 }}>
                      {Math.floor(dtDate.getTime() / 1000)}
                    </code>
                    <button
                      className="btn btn-subtle btn-sm"
                      aria-label="Copy seconds"
                      onClick={() =>
                        copyVal(Math.floor(dtDate.getTime() / 1000).toString(), 'Seconds')
                      }
                    >
                      <Copy size={16} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Milliseconds:</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <code style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 600 }}>
                      {dtDate.getTime()}
                    </code>
                    <button
                      aria-label="Copy milliseconds"
                      className="btn btn-subtle btn-sm"
                      onClick={() => copyVal(dtDate.getTime().toString(), 'Milliseconds')}
                    >
                      <Copy size={16} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Relative:</span>
                  <span style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 500 }}>
                    {getRelativeTime(dtDate)}
                  </span>
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--danger)', fontSize: 13 }}>Invalid date input.</div>
            )}
          </div>
        </div>
      </div>
    </ToolLayout>
  );
};
