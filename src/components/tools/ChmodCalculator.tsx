import React, { useState } from 'react';
import { formatMode, parseMode } from '@/services/chmod';
import { ToolLayout } from '../common/ToolLayout';
import { Field, ToolPanel, ValueRow } from '../common/ToolParts';

const PEOPLE = ['Owner', 'Group', 'Everyone'];
const RIGHTS = ['Read', 'Write', 'Run'];

export const ChmodCalculator: React.FC = () => {
  const [mode, setMode] = useState(0o755);
  const [draft, setDraft] = useState<string | null>(null);
  const { octal, letters } = formatMode(mode);
  const text = draft ?? octal;

  return (
    <ToolLayout toolId="chmod-calculator" title="Chmod Calculator" description="Work out file permissions as a number, letters and a command.">
      <div className="tool-split-container">
        <ToolPanel title="Permissions">
          <table className="data-table">
            <thead>
              <tr>
                <td />
                {RIGHTS.map((right) => (
                  <th key={right} scope="col">
                    {right}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PEOPLE.map((person, row) => (
                <tr key={person}>
                  <th scope="row">{person}</th>
                  {RIGHTS.map((right, column) => {
                    const bit = 0o400 >> (row * 3 + column);
                    return (
                      <td key={right}>
                        <input type="checkbox" aria-label={`${person}: ${right.toLowerCase()}`} checked={(mode & bit) !== 0} onChange={() => setMode(mode ^ bit)} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="tool-form">
            <Field label="Or type a number or letters">
              <input
                type="text"
                value={text}
                aria-invalid={parseMode(text) === null}
                onChange={(e) => {
                  setDraft(e.target.value);
                  const typed = parseMode(e.target.value);
                  if (typed !== null) setMode(typed);
                }}
                onBlur={() => setDraft(null)}
                placeholder="755 or rwxr-xr-x"
                spellCheck={false}
                autoCapitalize="none"
              />
            </Field>
          </div>
        </ToolPanel>
        <ToolPanel title="Result">
          <div className="value-rows one-column">
            <ValueRow label="Number" value={octal} />
            <ValueRow label="Letters" value={letters} />
            <ValueRow label="Command" value={`chmod ${octal} file`} />
            {(mode & 0o002) !== 0 && <p className="note note-warning">Everyone on this computer can change this file.</p>}
          </div>
        </ToolPanel>
      </div>
    </ToolLayout>
  );
};
