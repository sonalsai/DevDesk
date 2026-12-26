import React, { useState } from 'react';
import { ToolLayout } from '../common/ToolLayout';
import { RefreshCw, Copy, Check, Download } from 'lucide-react';
import { useToast } from '@/hooks';
import { uuidV7 } from '@/services/uuid';
import { Segmented } from '../common/ToolParts';

type Version = 'v4' | 'v7';
const createIds = (count: number, version: Version) =>
  Array.from({ length: count }, () => (version === 'v7' ? uuidV7() : (crypto.randomUUID() as string)));

export const UuidGenerator: React.FC = () => {
  const { showToast } = useToast();
  const [count, setCount] = useState<number>(5);
  const [version, setVersion] = useState<Version>('v4');
  const [uppercase, setUppercase] = useState<boolean>(false);
  const [hyphenated, setHyphenated] = useState<boolean>(true);
  const [ids, setIds] = useState<string[]>(() => createIds(5, 'v4'));
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);

  const uuids = ids.map((id) => {
    const text = hyphenated ? id : id.replaceAll('-', '');
    return uppercase ? text.toUpperCase() : text;
  });

  const copyIndividual = (uuid: string, index: number) => {
    navigator.clipboard.writeText(uuid);
    setCopiedIndex(index);
    showToast('UUID copied', 'success', 1500);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  const copyAll = () => {
    navigator.clipboard.writeText(uuids.join('\n'));
    setCopiedAll(true);
    showToast(`Copied ${uuids.length} UUIDs`, 'success', 2000);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const downloadAll = () => {
    const blob = new Blob([uuids.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `uuids-${count}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded UUID list', 'info', 1500);
  };

  return (
    <ToolLayout
      toolId="uuid-generator"
      title="UUID Generator"
      description="Make UUIDs, one or many: random (version 4) or sorted by time (version 7)."
      actions={
        <>
          <div className="toolbar-group">
            <button className="btn btn-primary btn-sm" onClick={() => setIds(createIds(count, version))}>
              <RefreshCw size={16} />
              <span>Regenerate</span>
            </button>

            <Segmented
              label="Version"
              options={{ v4: 'Version 4', v7: 'Version 7' }}
              value={version}
              onChange={(next) => {
                setVersion(next);
                setIds(createIds(count, next));
              }}
            />

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
              <span>Count:</span>
              <select
                value={count}
                onChange={(e) => {
                  setCount(Number(e.target.value));
                  setIds(createIds(Number(e.target.value), version));
                }}
                style={{ padding: '3px 8px', fontSize: 13 }}
              >
                <option value={1}>1</option>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={uppercase}
                onChange={(e) => setUppercase(e.target.checked)}
              />
              <span>Uppercase</span>
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={hyphenated}
                onChange={(e) => setHyphenated(e.target.checked)}
              />
              <span>Hyphenated</span>
            </label>
          </div>

          <div className="toolbar-group">
            <button className="btn btn-secondary btn-sm" onClick={downloadAll}>
              <Download size={16} />
              <span>Download</span>
            </button>
            <button
              className={`btn btn-sm ${copiedAll ? 'btn-on' : 'btn-secondary'}`}
              onClick={copyAll}
            >
              {copiedAll ? <Check size={16} /> : <Copy size={16} />}
              <span>{copiedAll ? 'All Copied' : 'Copy All'}</span>
            </button>
          </div>
        </>
      }
    >
      <div className="tool-panel" style={{ minHeight: '420px', flex: 1 }}>
        <div className="tool-panel-header">
          <span>{version === 'v4' ? 'Random UUIDs' : 'UUIDs that sort by the time they were made'}</span>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{uuids.length} items</span>
        </div>

        <div style={{ padding: '12px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {uuids.map((id, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                backgroundColor: 'var(--bg-code)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ color: 'var(--text-muted)', fontSize: 13, width: 24 }}>
                  {index + 1}.
                </span>
                <span style={{ color: 'var(--text-primary)' }}>{id}</span>
              </div>
              <button
                className={`btn btn-subtle btn-sm ${copiedIndex === index ? 'btn-primary' : ''}`}
                onClick={() => copyIndividual(id, index)}
                title="Copy this UUID"
              >
                {copiedIndex === index ? <Check size={16} /> : <Copy size={16} />}
                <span>{copiedIndex === index ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </ToolLayout>
  );
};
