import React, { useState, useMemo } from 'react';
import { ToolLayout } from '../common/ToolLayout';
import { Clock, Copy, Check, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks';
import { cronFields, describeCron, nextRuns } from '../../services/cron';

const PRESETS = [
  { name: 'Every 5 minutes', expression: '*/5 * * * *' },
  { name: 'Every hour', expression: '0 * * * *' },
  { name: 'Every day at midnight', expression: '0 0 * * *' },
  { name: 'Weekdays at 9:00 AM', expression: '0 9 * * 1-5' },
  { name: 'Sundays at midnight', expression: '0 0 * * 0' },
  { name: 'First of the month', expression: '0 0 1 * *' },
];

const FIELD_HELP = [
  ['Minute', '0-59'],
  ['Hour', '0-23'],
  ['Day of month', '1-31'],
  ['Month', '1-12 or JAN-DEC'],
  ['Day of week', '0-7 or SUN-SAT'],
];

export const CronHelper: React.FC = () => {
  const { showToast } = useToast();
  const [expression, setExpression] = useState('0 9 * * 1-5');
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => {
    try {
      return { text: describeCron(expression), runs: nextRuns(expression), error: false };
    } catch (err) {
      return { text: (err as Error).message, runs: [], error: true };
    }
  }, [expression]);

  const parts = cronFields(expression);

  const copyExpression = () => {
    navigator.clipboard.writeText(expression);
    setCopied(true);
    showToast('Copied cron expression', 'success', 1500);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <ToolLayout
      toolId="cron-helper"
      title="Cron Helper"
      description="See what a cron schedule means and when it runs next."
      actions={
        <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Examples:</span>
          {PRESETS.map((p) => (
            <button key={p.name} className="btn btn-subtle btn-sm" onClick={() => setExpression(p.expression)}>
              {p.name}
            </button>
          ))}
        </div>
      }
    >
      <div className="tool-panel" style={{ padding: 18, gap: 12 }}>
        <label htmlFor="cron-expression" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
          Cron expression
        </label>
        <div style={{ display: 'flex', gap: 12 }}>
          <input
            id="cron-expression"
            type="text"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            placeholder="* * * * *"
            spellCheck={false}
            aria-invalid={result.error}
            aria-describedby="cron-meaning"
            style={{ flex: 1, minWidth: 0, fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 600 }}
          />
          <button className="btn btn-secondary" onClick={copyExpression}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div
          id="cron-meaning"
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            backgroundColor: result.error ? 'var(--danger-subtle)' : 'var(--accent-subtle)',
            border: `1px solid ${result.error ? 'var(--danger)' : 'var(--accent)'}`,
            borderRadius: 'var(--radius-md)',
            color: result.error ? 'var(--danger)' : 'var(--text-primary)',
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          {result.error ? <AlertTriangle size={16} /> : <Clock size={16} style={{ color: 'var(--accent)' }} />}
          <span>{result.text}</span>
        </div>
      </div>

      <div className="tool-split-container">
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span>Next runs (your local time)</span>
          </div>
          <ol style={{ margin: 0, padding: '14px 14px 14px 36px', fontFamily: 'var(--font-mono)', fontSize: 13, lineHeight: 2.1 }}>
            {result.runs.map((run) => (
              <li key={run.getTime()}>
                {run.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}
              </li>
            ))}
          </ol>
          {result.runs.length === 0 && (
            <p style={{ padding: '0 16px 16px', margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              {result.error ? 'There are no run times to show.' : 'This date never occurs, so the job never runs.'}
            </p>
          )}
        </div>

        <div className="tool-panel">
          <div className="tool-panel-header">
            <span>The five fields</span>
          </div>
          <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
            <tbody>
              {FIELD_HELP.map(([name, range], i) => (
                <tr key={name} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <th scope="row" style={{ textAlign: 'left', fontWeight: 500, padding: '9px 14px' }}>{name}</th>
                  <td style={{ padding: '9px 14px', fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{parts[i] ?? '-'}</td>
                  <td style={{ padding: '9px 14px', color: 'var(--text-muted)' }}>{range}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ padding: '10px 14px', margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
            <code>*</code> any, <code>1,5</code> list, <code>1-5</code> range, <code>*/10</code> every 10. If both day fields are
            set, the job runs when either one matches. Shortcuts work too: <code>@hourly</code>, <code>@daily</code>,{' '}
            <code>@weekly</code>, <code>@monthly</code>, <code>@yearly</code>.
          </p>
        </div>
      </div>
    </ToolLayout>
  );
};
