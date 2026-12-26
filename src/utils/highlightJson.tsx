import type { ReactNode } from 'react';

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/g;

/** Colors text that looks like JSON. Anything else, or a very long text, comes back unchanged. */
export function highlightJson(text: string): ReactNode {
  if (text.length > 50_000 || !/^\s*[[{]/.test(text)) return text;

  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const token = match[1] ?? match[0];
    const kind = match[1] ? (match[2] ? 'key' : 'string') : 'value';
    parts.push(text.slice(last, match.index));
    parts.push(
      <span key={match.index} className={`code-${kind}`}>
        {token}
      </span>
    );
    last = match.index + token.length;
  }
  parts.push(text.slice(last));
  return parts;
}
