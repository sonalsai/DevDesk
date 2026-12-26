import React, { useState, useMemo } from 'react';
import { ToolLayout } from '../common/ToolLayout';
import { CodeEditor } from '../common/CodeEditor';
import { CheckCircle, AlertTriangle, ArrowUpDown, ListTree, Code2 } from 'lucide-react';
import { useToast } from '@/hooks';
import { isExactNumber, parseJsonExact } from '@/utils/json';

export const JsonFormatter: React.FC = () => {
  const { showToast } = useToast();
  const [input, setInput] = useState<string>(`{
  "name": "example",
  "version": "1.0.0",
  "private": true,
  "tags": ["one", "two"],
  "author": { "name": "Ada", "active": true }
}`);
  const [indent, setIndent] = useState<string>('2');
  const [sortKeys, setSortKeys] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'code' | 'tree'>('code');

  const { output, error } = useMemo(() => {
    if (!input.trim()) {
      return { output: '', error: null };
    }
    try {
      let parsed = parseJsonExact(input);

      if (sortKeys && typeof parsed === 'object' && parsed !== null) {
        const sortObject = (obj: any): any => {
          if (Array.isArray(obj)) {
            return obj.map(sortObject);
          } else if (obj !== null && typeof obj === 'object' && !isExactNumber(obj)) {
            return Object.keys(obj)
              .sort()
              .reduce((result: any, key: string) => {
                result[key] = sortObject(obj[key]);
                return result;
              }, {});
          }
          return obj;
        };
        parsed = sortObject(parsed);
      }

      return {
        output: JSON.stringify(parsed, null, indent === 'tab' ? '\t' : Number(indent)),
        error: null,
      };
    } catch (err: any) {
      // Extract line and column if available
      let errorMsg = err.message || 'Invalid JSON';
      const match = err.message.match(/at position (\d+)/i) || err.message.match(/line (\d+) column (\d+)/i);
      if (match) {
        if (match[2]) {
          errorMsg = `Parse error at line ${match[1]}, column ${match[2]}: ${err.message}`;
        } else {
          const pos = parseInt(match[1], 10);
          const lines = input.substring(0, pos).split('\n');
          const line = lines.length;
          const col = lines[lines.length - 1].length + 1;
          errorMsg = `Parse error at line ${line}, column ${col}: ${err.message}`;
        }
      }
      return { output: '', error: errorMsg };
    }
  }, [input, indent, sortKeys]);

  const handleFormat = () => {
    if (output) {
      setInput(output);
      showToast('Your JSON is formatted', 'success', 1500);
    }
  };

  // Interactive Tree View Component
  const renderJsonTree = (data: any, name?: string): React.ReactNode => {
    if (data === null) {
      return (
        <div className="json-tree-item">
          {name && <span className="json-key">"{name}": </span>}
          <span className="json-null">null</span>
        </div>
      );
    }

    if (typeof data === 'boolean') {
      return (
        <div className="json-tree-item">
          {name && <span className="json-key">"{name}": </span>}
          <span className="json-boolean">{data.toString()}</span>
        </div>
      );
    }

    if (typeof data === 'number' || isExactNumber(data)) {
      return (
        <div className="json-tree-item">
          {name && <span className="json-key">"{name}": </span>}
          <span className="json-number">{isExactNumber(data) ? data.rawJSON : data}</span>
        </div>
      );
    }

    if (typeof data === 'string') {
      return (
        <div className="json-tree-item">
          {name && <span className="json-key">"{name}": </span>}
          <span className="json-string">"{data}"</span>
        </div>
      );
    }

    if (Array.isArray(data)) {
      return (
        <details className="json-tree-item" open>
          <summary style={{ cursor: 'pointer', color: 'var(--text-secondary)' }}>
            {name && <span className="json-key">"{name}": </span>}
            <span style={{ color: 'var(--text-muted)' }}>[{data.length} items]</span>
          </summary>
          <div style={{ paddingLeft: 12 }}>
            {data.map((item, idx) => (
              <div key={idx}>{renderJsonTree(item, idx.toString())}</div>
            ))}
          </div>
        </details>
      );
    }

    if (typeof data === 'object') {
      const keys = Object.keys(data);
      return (
        <details className="json-tree-item" open>
          <summary style={{ cursor: 'pointer', color: 'var(--text-secondary)' }}>
            {name && <span className="json-key">"{name}": </span>}
            <span style={{ color: 'var(--text-muted)' }}>&#123;{keys.length} keys&#125;</span>
          </summary>
          <div style={{ paddingLeft: 12 }}>
            {keys.map((key) => (
              <div key={key}>{renderJsonTree(data[key], key)}</div>
            ))}
          </div>
        </details>
      );
    }

    return null;
  };

  let parsedForTree: any = null;
  if (viewMode === 'tree') {
    try {
      parsedForTree = parseJsonExact(input);
    } catch {
      parsedForTree = null;
    }
  }

  return (
    <ToolLayout
      toolId="json-formatter"
      title="JSON Formatter"
      description="Check, format, minify and sort JSON, or browse it as a tree."
      actions={
        <>
          <div className="toolbar-group">
            <button
              className="btn btn-primary btn-sm"
              onClick={handleFormat}
              disabled={!output || output === input}
              title="Replace your JSON with the result"
            >
              Format
            </button>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
              <span>Indent:</span>
              <select
                value={indent}
                onChange={(e) => setIndent(e.target.value)}
                style={{ padding: '3px 6px', fontSize: 13 }}
              >
                <option value="2">2 spaces</option>
                <option value="4">4 spaces</option>
                <option value="tab">Tabs</option>
                <option value="0">Minified</option>
              </select>
            </label>
            <button
              className={`btn btn-sm ${sortKeys ? 'btn-on' : 'btn-secondary'}`}
              onClick={() => setSortKeys(!sortKeys)}
              title="Sort object keys alphabetically"
            >
              <ArrowUpDown size={16} />
              <span>Sort Keys</span>
            </button>
          </div>

          <div className="toolbar-group">
            <div className="segmented">
              <button
                className={`btn btn-sm ${viewMode === 'code' ? 'btn-on' : 'btn-secondary'}`}
                onClick={() => setViewMode('code')}
              >
                <Code2 size={16} />
                <span>Code</span>
              </button>
              <button
                className={`btn btn-sm ${viewMode === 'tree' ? 'btn-on' : 'btn-secondary'}`}
                onClick={() => setViewMode('tree')}
              >
                <ListTree size={16} />
                <span>Tree</span>
              </button>
            </div>
          </div>
        </>
      }
    >
      {error ? (
        <div
          style={{
            backgroundColor: 'var(--danger-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '8px 12px',
            color: 'var(--danger)',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertTriangle size={15} />
          <span>{error}</span>
        </div>
      ) : input.trim() ? (
        <div
          style={{
            backgroundColor: 'var(--success-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '6px 12px',
            color: 'var(--success)',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <CheckCircle size={16} />
          <span>Valid JSON</span>
        </div>
      ) : null}

      <div className="tool-split-container">
        <CodeEditor
          label="Your JSON"
          value={input}
          onChange={setInput}
          placeholder="Paste raw JSON here..."
          onClear={() => setInput('')}
        />

        {viewMode === 'code' ? (
          <CodeEditor
            label="Result"
            value={output}
            readOnly
            downloadFilename="formatted.json"
            placeholder="Formatted output will appear here..."
          />
        ) : (
          <div className="tool-panel">
            <div className="tool-panel-header">
              <span>Tree</span>
            </div>
            <div className="tool-editor-area" style={{ overflow: 'auto' }}>
              {parsedForTree ? (
                <div className="json-tree-container">{renderJsonTree(parsedForTree)}</div>
              ) : (
                <div style={{ color: 'var(--text-muted)', padding: 12 }}>
                  Tree view requires valid JSON input.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  );
};
