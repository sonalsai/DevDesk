import React, { useState } from 'react';
import { editLines, type LineOptions } from '@/services/text';
import { CodeEditor } from '../common/CodeEditor';
import { ToolLayout } from '../common/ToolLayout';
import { CheckField } from '../common/ToolParts';

const EXAMPLE = `banana
apple
item 10
item 2
Apple

banana`;

const SORTS: Record<NonNullable<LineOptions['sort']>, string> = {
  none: 'Keep the order',
  az: 'A to Z',
  za: 'Z to A',
  length: 'Shortest first',
  reverse: 'Turn around',
};

export const TextLineTools: React.FC = () => {
  const [text, setText] = useState(EXAMPLE);
  const [options, setOptions] = useState<LineOptions>({ trim: true, removeEmpty: true, unique: true, ignoreCase: false, sort: 'az' });
  const check = (key: 'trim' | 'removeEmpty' | 'unique' | 'ignoreCase', label: string) => (
    <CheckField label={label} checked={options[key] ?? false} onChange={(checked) => setOptions({ ...options, [key]: checked })} />
  );

  return (
    <ToolLayout
      toolId="text-line-tools"
      title="Text Line Tools"
      description="Sort lines, remove doubles and empty lines, and trim spaces."
      actions={
        <>
          <label className="toolbar-field">
            <span>Sort</span>
            <select value={options.sort} onChange={(e) => setOptions({ ...options, sort: e.target.value as LineOptions['sort'] })}>
              {Object.entries(SORTS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {check('trim', 'Trim spaces')}
          {check('removeEmpty', 'Remove empty lines')}
          {check('unique', 'Remove doubles')}
          {options.unique && check('ignoreCase', 'Ignore case')}
        </>
      }
    >
      <div className="tool-split-container">
        <CodeEditor label="Lines" value={text} onChange={setText} onClear={() => setText('')} placeholder="Paste a list..." />
        <CodeEditor label="Result" value={editLines(text, options)} readOnly downloadFilename="lines.txt" />
      </div>
    </ToolLayout>
  );
};
