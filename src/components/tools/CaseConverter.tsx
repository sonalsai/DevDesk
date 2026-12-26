import React, { useState } from 'react';
import { convertCase, type CaseName } from '@/services/text';
import { ToolLayout } from '../common/ToolLayout';
import { ToolPanel, ValueRow } from '../common/ToolParts';

const CASES: [CaseName, string][] = [
  ['camel', 'camelCase'],
  ['pascal', 'PascalCase'],
  ['snake', 'snake_case'],
  ['constant', 'CONSTANT'],
  ['kebab', 'kebab-case'],
  ['title', 'Title Case'],
  ['upper', 'UPPERCASE'],
  ['lower', 'lowercase'],
];

export const CaseConverter: React.FC = () => {
  const [text, setText] = useState('user account settings');
  return (
    <ToolLayout toolId="case-converter" title="Case Converter" description="Change text to camelCase, snake_case, kebab-case and more.">
      <ToolPanel
        title="Text"
        actions={
          <button className="btn btn-subtle btn-sm" onClick={() => setText('')}>
            Clear
          </button>
        }
      >
        <textarea className="tool-editor-area short-editor" aria-label="Text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a name, or a list with one name on each line..." spellCheck={false} />
      </ToolPanel>
      <section className="tool-panel" aria-label="Results">
        <div className="value-rows">
          {CASES.map(([name, label]) => (
            <ValueRow key={name} label={label} value={convertCase(text, name)} />
          ))}
        </div>
      </section>
    </ToolLayout>
  );
};
