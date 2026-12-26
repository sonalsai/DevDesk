import React, { useMemo, useState } from 'react';
import { jsonToTypescript } from '@/services/jsonToTypescript';
import { CodeEditor } from '../common/CodeEditor';
import { ToolLayout } from '../common/ToolLayout';
import { ErrorNote, Segmented } from '../common/ToolParts';

const EXAMPLE = `{
  "id": 1,
  "name": "Ada Khan",
  "roles": ["admin", "editor"],
  "orders": [
    { "id": 10, "total": 25.5, "note": null },
    { "id": 11, "total": 8 }
  ]
}`;

export const JsonToTypescript: React.FC = () => {
  const [input, setInput] = useState(EXAMPLE);
  const [rootName, setRootName] = useState('Root');
  const [style, setStyle] = useState<'interface' | 'type'>('interface');

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };
    try {
      return { output: jsonToTypescript(input, { rootName, style }), error: '' };
    } catch (err) {
      return { output: '', error: (err as Error).message };
    }
  }, [input, rootName, style]);

  return (
    <ToolLayout
      toolId="json-to-typescript"
      title="JSON to TypeScript"
      description="Write TypeScript types that describe a JSON sample."
      actions={
        <>
          <Segmented label="Write as" options={{ interface: 'interface', type: 'type' }} value={style} onChange={setStyle} />
          <label className="toolbar-field">
            <span>Name</span>
            <input type="text" value={rootName} onChange={(e) => setRootName(e.target.value)} spellCheck={false} autoCapitalize="none" />
          </label>
        </>
      }
    >
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="tool-split-container">
        <CodeEditor label="JSON" value={input} onChange={setInput} onClear={() => setInput('')} placeholder="Paste a JSON sample..." />
        <CodeEditor label="TypeScript" value={output} readOnly downloadFilename="types.ts" />
      </div>
    </ToolLayout>
  );
};
