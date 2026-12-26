import React, { useState } from 'react';
import { ToolLayout } from '../common/ToolLayout';
import { CodeEditor } from '../common/CodeEditor';
import { FileX2 } from 'lucide-react';
import { GITIGNORE_PRESETS, generateGitignoreContent } from '../../services/gitignorePresets';

export const GitignoreTool: React.FC = () => {
  const [selected, setSelected] = useState<string[]>(['node', 'env-files', 'os-system']);
  const [custom, setCustom] = useState('');

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));

  return (
    <ToolLayout
      toolId="gitignore"
      title=".gitignore Generator"
      description="Pick what your project uses and copy a ready .gitignore file."
      icon={FileX2}
    >
      <div className="tool-split-container">
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span>Include rules for</span>
          </div>
          <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {GITIGNORE_PRESETS.map((preset) => (
              <label key={preset.id} style={{ display: 'flex', gap: 10, fontSize: 13, cursor: 'pointer' }} title={preset.description}>
                <input type="checkbox" checked={selected.includes(preset.id)} onChange={() => toggle(preset.id)} />
                <span>{preset.name}</span>
              </label>
            ))}
            <label htmlFor="gitignore-custom" style={{ fontSize: 12, fontWeight: 600, marginTop: 6 }}>
              Your own patterns (one per line)
            </label>
            <textarea
              id="gitignore-custom"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="coverage/"
              rows={3}
              spellCheck={false}
              style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5 }}
            />
          </div>
        </div>
        <CodeEditor
          label=".gitignore"
          value={generateGitignoreContent(selected, custom.split('\n'))}
          readOnly
          downloadFilename=".gitignore"
        />
      </div>
    </ToolLayout>
  );
};
