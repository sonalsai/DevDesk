import React, { useCallback, useState } from 'react';
import { Info, X } from 'lucide-react';
import { useWork } from '@/hooks';
import { HASH_ALGORITHMS, hash, hmac } from '@/services/hash';
import { formatBytes } from '@/utils/image';
import { FileDrop } from '../common/FileDrop';
import { ToolLayout } from '../common/ToolLayout';
import { CheckField, CopyButton, ErrorNote, Field, ToolPanel } from '../common/ToolParts';

export const HashGenerator: React.FC = () => {
  const [input, setInput] = useState('The quick brown fox jumps over the lazy dog');
  const [file, setFile] = useState<File | null>(null);
  const [key, setKey] = useState('');
  const [uppercase, setUppercase] = useState(false);

  const work = useCallback(async () => {
    if (!file && !input) return null;
    if (!crypto.subtle) throw new Error('Hashes need a secure page (HTTPS or localhost).');
    // ponytail: reads the whole file into memory, because Web Crypto can't hash in pieces. Files over about 2 GB fail.
    const data = file ? await file.arrayBuffer() : new TextEncoder().encode(input);
    return Promise.all(HASH_ALGORITHMS.map((algorithm) => (key ? hmac(algorithm, data, key) : hash(algorithm, data))));
  }, [file, input, key]);
  const { value: hashes, last: shown, error } = useWork(work);

  return (
    <ToolLayout
      toolId="hash-generator"
      title="Hash Generator"
      description="Create SHA-1, SHA-256, SHA-384 and SHA-512 hashes of text or a file, with or without a key."
      actions={<CheckField label="Uppercase" checked={uppercase} onChange={setUppercase} />}
    >
      <ToolPanel
        title={file ? 'File' : 'Input text'}
        actions={
          <>
            <FileDrop look="button" label="Open file" accept="" onFile={setFile} />
            <button className="btn btn-subtle btn-sm" onClick={() => (file ? setFile(null) : setInput(''))}>
              {file && <X size={16} />}
              <span>{file ? 'Remove file' : 'Clear'}</span>
            </button>
          </>
        }
      >
        {file ? (
          <p className="code-block">
            {file.name} ({formatBytes(file.size)})
          </p>
        ) : (
          <textarea className="tool-editor-area short-editor" aria-label="Input text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type or paste text, or drop a file here..." />
        )}
      </ToolPanel>

      <ToolPanel title="Key (HMAC)">
        <div className="tool-form">
          <Field label="Only someone with the same key can make the same hash. Leave it empty for a plain hash.">
            <input type="text" value={key} onChange={(e) => setKey(e.target.value)} placeholder="No key" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          </Field>
        </div>
      </ToolPanel>

      {error && <ErrorNote>{error}</ErrorNote>}
      {HASH_ALGORITHMS.map((algorithm, i) => {
        const write = (list: string[] | null) => (list ? (uppercase ? list[i].toUpperCase() : list[i]) : '');
        const name = key ? `HMAC-${algorithm}` : algorithm;
        return (
          <ToolPanel key={algorithm} title={algorithm === 'SHA-1' ? `${name} (old checksums only, not secure)` : name} actions={<CopyButton size="short" text={write(hashes)} label={name} />}>
            <p className="code-block">{write(shown) || 'The hash appears here.'}</p>
          </ToolPanel>
        );
      })}

      <p className="hint" style={{ display: 'flex', gap: 8 }}>
        <Info size={16} style={{ flexShrink: 0 }} />
        A hash only works one way, so it can&apos;t be turned back into the text. For storing passwords use bcrypt or Argon2 instead.
      </p>
    </ToolLayout>
  );
};
