import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { buildUrl, parseUrl, type UrlParts } from '@/services/url';
import { ToolLayout } from '../common/ToolLayout';
import { CopyButton, ErrorNote, ToolPanel } from '../common/ToolParts';

const EXAMPLE = 'https://api.example.com:8443/v1/users?page=2&sort=name#top';
const PARTS: [keyof UrlParts & ('protocol' | 'username' | 'password' | 'host' | 'port' | 'path' | 'hash'), string][] = [
  ['protocol', 'Protocol'],
  ['username', 'User'],
  ['password', 'Password'],
  ['host', 'Host'],
  ['port', 'Port'],
  ['path', 'Path'],
  ['hash', 'Hash'],
];
const plain = { spellCheck: false, autoCapitalize: 'none', autoCorrect: 'off', autoComplete: 'off' };

export const UrlParser: React.FC = () => {
  const [text, setText] = useState(EXAMPLE);
  // Kept apart from the text, so that a part can be empty or unfinished while you type
  const [parts, setParts] = useState<UrlParts | null>(() => parseUrl(EXAMPLE));

  const edit = (change: Partial<UrlParts>) => {
    if (!parts) return;
    const next = { ...parts, ...change };
    setParts(next);
    setText(buildUrl(next));
  };
  const editQuery = (query: UrlParts['query']) => edit({ query, search: '' });

  return (
    <ToolLayout
      toolId="url-parser"
      title="URL Parser"
      description="Split a URL into its parts, edit them, and copy the new URL."
      actions={<CopyButton className="btn-primary" text={text} label="URL" />}
    >
      <ToolPanel title="URL">
        <textarea
          className="tool-editor-area short-editor url-text"
          aria-label="URL"
          value={text}
          onChange={(e) => {
            // A URL has no line breaks, but one copied from an email can
            const url = e.target.value.replace(/\s*\n\s*/g, '');
            setText(url);
            setParts(parseUrl(url));
          }}
          placeholder="https://example.com/path?name=value"
          {...plain}
        />
      </ToolPanel>
      {!parts && text.trim() && <ErrorNote>This is not a complete URL.</ErrorNote>}
      <div className="tool-split-container">
        <ToolPanel title="Parts">
          <div className="part-list">
            {parts &&
              PARTS.filter(([key]) => !/username|password/.test(key) || parts.username || parts.password).map(([key, label]) => (
                <label key={key}>
                  <span>{label}</span>
                  <input type="text" value={parts[key]} onChange={(e) => edit({ [key]: e.target.value.replace({ protocol: /[:/\s]/g, port: /\D/g, hash: /^#/ }[key as string] ?? '', '') })} {...plain} />
                </label>
              ))}
          </div>
        </ToolPanel>
        <ToolPanel
          title="Query"
          actions={
            <button className="btn btn-subtle btn-sm" disabled={!parts} onClick={() => editQuery([...parts!.query, ['', '']])}>
              <Plus size={16} />
              <span>Add</span>
            </button>
          }
        >
          <div className="part-list">
            {parts?.query.map(([name, value], i) => {
              const set = (row: [string, string]) => editQuery(parts.query.map((old, n) => (n === i ? row : old)));
              return (
                <div key={i}>
                  <input type="text" aria-label={`Name ${i + 1}`} placeholder="Name" value={name} onChange={(e) => set([e.target.value, value])} {...plain} />
                  <input type="text" aria-label={`Value ${i + 1}`} placeholder="Value" value={value} onChange={(e) => set([name, e.target.value])} {...plain} />
                  <button className="btn-icon" aria-label={`Remove ${name || `row ${i + 1}`}`} onClick={() => editQuery(parts.query.filter((_, n) => n !== i))}>
                    <X size={16} />
                  </button>
                </div>
              );
            })}
            {parts?.query.length === 0 && <p className="hint">This URL has no query.</p>}
          </div>
        </ToolPanel>
      </div>
    </ToolLayout>
  );
};
