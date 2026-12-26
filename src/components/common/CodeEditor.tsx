import React, { useRef, useState, useCallback, useMemo } from 'react';
import { Copy, Check, Trash2, Download } from 'lucide-react';
import { useToast, useWorkspace } from '@/hooks';
import { highlightJson } from '@/utils/highlightJson';

interface CodeEditorProps {
  label: string;
  value: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  onClear?: () => void;
  downloadFilename?: string;
  actions?: React.ReactNode;
  height?: string | number;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  label,
  value,
  onChange,
  placeholder,
  readOnly = false,
  onClear,
  downloadFilename,
  actions,
  height,
}) => {
  const { showToast } = useToast();
  const { tabSize, lineNumbers, wordWrap } = useWorkspace().data.settings;
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLPreElement>(null);
  // Wrapped lines could break in another place than the text you type in
  const colored = useMemo(() => (wordWrap ? value : highlightJson(value)), [value, wordWrap]);

  const handleCopy = useCallback(() => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    showToast('Copied to clipboard', 'success', 2000);
    setTimeout(() => setCopied(false), 2000);
  }, [value, showToast]);

  const handleDownload = useCallback(() => {
    if (!value) return;
    const blob = new Blob([value], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadFilename || 'devdesk-export.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('File downloaded', 'info', 2000);
  }, [value, downloadFilename, showToast]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (readOnly) return;
    // Shift+Tab still moves focus, so keyboard users are not trapped in the editor
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const spaces = ' '.repeat(tabSize);

      const newValue = value.substring(0, start) + spaces + value.substring(end);
      if (onChange) onChange(newValue);

      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + tabSize;
      }, 0);
    }
  };

  const lineCount = value ? value.split('\n').length : 1;
  const charCount = value ? value.length : 0;
  const byteCount = new Blob([value]).size;

  return (
    <div className="tool-panel" style={{ height: height || undefined }}>
      <div className="tool-panel-header">
        <span>{label}</span>
        <div className="tool-panel-actions">
          {actions}
          {onClear && !readOnly && (
            <button
              className="btn btn-subtle btn-sm"
              onClick={onClear}
              title="Clear input"
              aria-label="Clear input"
            >
              <Trash2 size={16} />
              <span>Clear</span>
            </button>
          )}
          {downloadFilename && (
            <button
              className="btn btn-subtle btn-sm"
              onClick={handleDownload}
              disabled={!value}
              title="Download content"
            >
              <Download size={16} />
              <span>Download</span>
            </button>
          )}
          <button
            className={`btn btn-subtle btn-sm ${copied ? 'btn-on' : ''}`}
            onClick={handleCopy}
            disabled={!value}
            title="Copy to clipboard"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden' }}>
        {/* Wrapped lines would no longer sit next to their number */}
        {lineNumbers && !wordWrap && (
          <div
            ref={gutterRef}
            aria-hidden="true"
            className="editor-gutter"
          >
            {Array.from({ length: lineCount }).map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
        )}

        <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
        {colored !== value && (
          <pre ref={layerRef} aria-hidden="true" className="tool-editor-area code-layer" style={{ tabSize }}>
            {colored}
            {'\n '}
          </pre>
        )}
        <textarea
          ref={textareaRef}
          className="tool-editor-area"
          value={value}
          onChange={(e) => onChange && onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          readOnly={readOnly}
          spellCheck={false}
          aria-label={label}
          wrap={wordWrap ? 'soft' : 'off'}
          onScroll={(e) => {
            const { scrollTop, scrollLeft } = e.currentTarget;
            gutterRef.current?.scrollTo(0, scrollTop);
            layerRef.current?.scrollTo(scrollLeft, scrollTop);
          }}
          style={{ tabSize }}
        />
        </div>
      </div>

      <div className="tool-panel-footer">
        <span>
          {lineCount} {lineCount === 1 ? 'line' : 'lines'}, {charCount} characters
        </span>
        <span>
          {byteCount > 1024 ? `${(byteCount / 1024).toFixed(1)} KB` : `${byteCount} B`}
        </span>
      </div>
    </div>
  );
};
