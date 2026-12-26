import React, { useState, useEffect } from 'react';
import { ToolLayout } from '../common/ToolLayout';
import { Hash, Copy, Check, Info } from 'lucide-react';
import { useToast } from '@/hooks';

const ALGORITHMS = ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1'];

async function hashText(algorithm: string, text: string): Promise<string> {
  const digest = await crypto.subtle.digest(algorithm, new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export const HashGenerator: React.FC = () => {
  const { showToast } = useToast();
  const [input, setInput] = useState('The quick brown fox jumps over the lazy dog');
  const [uppercase, setUppercase] = useState(false);
  const [hashes, setHashes] = useState<string[]>([]);
  const [copiedAlgo, setCopiedAlgo] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;
    Promise.all(ALGORITHMS.map((a) => hashText(a, input)))
      .then((result) => !isCancelled && setHashes(result))
      .catch(() => !isCancelled && setHashes([])); // Web Crypto needs HTTPS or localhost
    return () => {
      isCancelled = true;
    };
  }, [input]);

  const copyHash = (hash: string, algo: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedAlgo(algo);
    showToast(`Copied ${algo} hash`, 'success', 1500);
    setTimeout(() => setCopiedAlgo(null), 1500);
  };

  return (
    <ToolLayout
      toolId="hash-generator"
      title="Hash Generator"
      description="Create SHA-1, SHA-256, SHA-384 and SHA-512 hashes of text."
      icon={Hash}
      actions={
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
          <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} />
          <span>Uppercase</span>
        </label>
      }
    >
      <div className="tool-panel">
        <div className="tool-panel-header">
          <label htmlFor="hash-input">Input text</label>
          <button className="btn btn-subtle btn-sm" onClick={() => setInput('')}>
            Clear
          </button>
        </div>
        <textarea
          id="hash-input"
          className="tool-editor-area"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or paste text to hash..."
          style={{ minHeight: 120, height: 120 }}
        />
      </div>

      {ALGORITHMS.map((algo, i) => {
        const hash = input && hashes[i] ? (uppercase ? hashes[i].toUpperCase() : hashes[i]) : '';
        return (
          <div className="tool-panel" key={algo}>
            <div className="tool-panel-header">
              <span>{algo === 'SHA-1' ? 'SHA-1 (old checksums only, not secure)' : algo}</span>
              <button className="btn btn-subtle btn-sm" onClick={() => copyHash(hash, algo)} disabled={!hash}>
                {copiedAlgo === algo ? <Check size={12} /> : <Copy size={12} />}
                <span>{copiedAlgo === algo ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div
              style={{
                padding: '10px 14px',
                backgroundColor: 'var(--bg-code)',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                wordBreak: 'break-all',
              }}
            >
              {hash || 'The hash appears here.'}
            </div>
          </div>
        );
      })}

      <p style={{ display: 'flex', gap: 8, margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        <Info size={14} style={{ flexShrink: 0 }} />
        A hash only works one way, so it can&apos;t be turned back into the text. For storing passwords use bcrypt or Argon2 instead.
      </p>
    </ToolLayout>
  );
};
