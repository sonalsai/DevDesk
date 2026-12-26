import React, { useState, useMemo } from 'react';
import { ToolLayout } from '../common/ToolLayout';
import { Copy, Check, Maximize2, Minimize2, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks';
import { renderMarkdown } from '../../services/markdown';

const SAMPLE_MARKDOWN = `# Project name

A short description with **bold**, *italic* and \`code\`.

## Getting started
1. Clone the repository
2. Run \`npm install\`
3. Run \`npm run dev\`

## To do
- [x] Write the first version
- [ ] Add tests

| Command | What it does |
| --- | --- |
| \`npm test\` | Runs the tests |
| \`npm run build\` | Builds the app |

> Read the [Markdown guide](https://www.markdownguide.org) for more.

\`\`\`typescript
const port: number = 3000;
\`\`\`
`;

export const MarkdownPreviewTool: React.FC = () => {
  const { showToast } = useToast();
  const [markdown, setMarkdown] = useState<string>(SAMPLE_MARKDOWN);
  const [copied, setCopied] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const htmlOutput = useMemo(() => {
    return renderMarkdown(markdown);
  }, [markdown]);

  const handleCopy = () => {
    navigator.clipboard.writeText(markdown);
    setCopied(true);
    showToast('Markdown copied to clipboard', 'success', 1500);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <ToolLayout
      toolId="markdown-preview"
      title="Markdown Preview"
      description="Write Markdown and see it rendered as you type."
      actions={
        <div className="toolbar-group">
          <button className="btn btn-secondary btn-sm" onClick={handleCopy}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? 'Copied' : 'Copy Markdown'}</span>
          </button>
          <button className="btn btn-subtle btn-sm" onClick={() => setMarkdown('')}>
            <Trash2 size={16} />
            <span>Clear</span>
          </button>
          <button
            className={`btn btn-sm ${isFullscreen ? 'btn-on' : 'btn-secondary'}`}
            onClick={() => setIsFullscreen(!isFullscreen)}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        </div>
      }
    >
      <div
        className="tool-split-container"
        style={
          isFullscreen
            ? {
                position: 'fixed',
                inset: 0,
                zIndex: 1500,
                backgroundColor: 'var(--bg-app)',
                padding: '20px',
                height: '100vh',
              }
            : undefined
        }
      >
        {/* Editor Panel */}
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span>Markdown Source</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {markdown.length} chars
            </span>
          </div>
          <textarea
            className="tool-editor-area"
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            aria-label="Write Markdown here"
            placeholder="Write Markdown here..."
            spellCheck={false}
          />
        </div>

        {/* Live Preview Panel */}
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span>Rendered Preview</span>
            {isFullscreen && (
              <button
                aria-label="Leave full screen"
                className="btn btn-subtle btn-sm"
                onClick={() => setIsFullscreen(false)}
              >
                <Minimize2 size={16} />
              </button>
            )}
          </div>
          <div
            className="tool-editor-area markdown-rendered"
            style={{
              backgroundColor: 'var(--bg-surface)',
              overflowY: 'auto',
            }}
            dangerouslySetInnerHTML={{ __html: htmlOutput }}
          />
        </div>
      </div>
    </ToolLayout>
  );
};
