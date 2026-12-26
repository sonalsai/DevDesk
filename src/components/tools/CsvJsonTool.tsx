import React, { useMemo, useState } from 'react';
import { csvToJson, jsonToCsv, parseCsv } from '@/services/csv';
import { CodeEditor } from '../common/CodeEditor';
import { FileDrop } from '../common/FileDrop';
import { ToolLayout } from '../common/ToolLayout';
import { CheckField, ErrorNote, Segmented, ToolPanel } from '../common/ToolParts';

const EXAMPLE = `id,name,email,active
1,Ada Khan,ada@example.com,true
2,"Lopez, Diego",diego@example.com,false
3,Maya Ito,maya@example.com,true`;

const DELIMITERS = { '': 'Automatic', ',': 'Comma', ';': 'Semicolon', '\t': 'Tab', '|': 'Pipe |' };
/** ponytail: enough to check the result; scroll the text for the rest */
const MAX_ROWS = 200;

export const CsvJsonTool: React.FC = () => {
  const [direction, setDirection] = useState<'csv' | 'json'>('csv');
  const [input, setInput] = useState(EXAMPLE);
  const [delimiter, setDelimiter] = useState('');
  const [types, setTypes] = useState(true);
  const [view, setView] = useState<'text' | 'table'>('text');
  const isFromCsv = direction === 'csv';

  const result = useMemo(() => {
    const empty = { output: '', headers: [] as string[], rows: [] as string[][], error: '' };
    if (!input.trim()) return empty;
    try {
      if (isFromCsv) {
        const { json, headers, rows } = csvToJson(input, { delimiter: delimiter || undefined, types });
        return { ...empty, output: json, headers, rows };
      }
      const output = jsonToCsv(input, delimiter || ',');
      const [headers = [], ...rows] = parseCsv(output, delimiter || ',').rows;
      return { ...empty, output, headers, rows };
    } catch (err) {
      return { ...empty, error: (err as Error).message };
    }
  }, [input, isFromCsv, delimiter, types]);
  const { output, headers, rows, error } = result;

  const turnAround = (next: 'csv' | 'json') => {
    if (next === direction) return;
    if (output) setInput(output);
    setDirection(next);
  };
  const viewSwitch = <Segmented label="Show the result as" options={{ text: isFromCsv ? 'JSON' : 'CSV', table: 'Table' }} value={view} onChange={setView} />;

  return (
    <ToolLayout
      toolId="csv-json"
      title="CSV ↔ JSON"
      description="Convert between CSV and JSON, and see the result as a table."
      actions={
        <>
          <Segmented label="Direction" options={{ csv: 'CSV to JSON', json: 'JSON to CSV' }} value={direction} onChange={turnAround} />
          <label className="toolbar-field">
            <span>Separator</span>
            <select value={delimiter} onChange={(e) => setDelimiter(e.target.value)}>
              {Object.entries(DELIMITERS).map(([key, label]) => (
                <option key={key} value={key}>
                  {key || isFromCsv ? label : 'Comma (usual)'}
                </option>
              ))}
            </select>
          </label>
          {isFromCsv && <CheckField label="Read numbers" checked={types} onChange={setTypes} />}
        </>
      }
    >
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="tool-split-container">
        <CodeEditor
          label={isFromCsv ? 'CSV' : 'JSON'}
          value={input}
          onChange={setInput}
          onClear={() => setInput('')}
          placeholder={isFromCsv ? 'Paste CSV, or cells copied from a spreadsheet...' : 'Paste a JSON list...'}
          actions={<FileDrop look="button" label="Open" accept=".csv,.tsv,.txt,.json" onFile={async (file) => setInput(await file.text())} />}
        />
        {view === 'text' ? (
          <CodeEditor label={isFromCsv ? 'JSON' : 'CSV'} value={output} readOnly downloadFilename={isFromCsv ? 'data.json' : 'data.csv'} actions={viewSwitch} />
        ) : (
          <ToolPanel
            title="Table"
            actions={viewSwitch}
            footer={
              <span>
                {rows.length} {rows.length === 1 ? 'row' : 'rows'}, {headers.length} {headers.length === 1 ? 'column' : 'columns'}
                {rows.length > MAX_ROWS && ` (the first ${MAX_ROWS} rows are shown)`}
              </span>
            }
          >
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Table">
              <table className="data-table">
                <thead>
                  <tr>
                    {headers.map((name, i) => (
                      <th key={i} scope="col">
                        {name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, MAX_ROWS).map((row, i) => (
                    <tr key={i}>
                      {headers.map((_, n) => (
                        <td key={n}>{row[n]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ToolPanel>
        )}
      </div>
    </ToolLayout>
  );
};
