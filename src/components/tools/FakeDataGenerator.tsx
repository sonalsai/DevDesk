import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { toCsv } from '@/services/csv';
import { FAKE_FIELDS, fakeRows } from '@/services/fakeData';
import { CodeEditor } from '../common/CodeEditor';
import { ToolLayout } from '../common/ToolLayout';
import { CheckField, NumberField, Segmented, ToolPanel } from '../common/ToolParts';

const FIELDS = Object.keys(FAKE_FIELDS);

export const FakeDataGenerator: React.FC = () => {
  const [count, setCount] = useState(10);
  const [format, setFormat] = useState<'json' | 'csv'>('json');
  const [fields, setFields] = useState(['id', 'name', 'email', 'city', 'date']);
  // Made with every field, so that ticking one does not change the others
  const [data, setData] = useState(() => fakeRows(FIELDS, 10));

  const rows = data.map((row) => Object.fromEntries(fields.map((field) => [field, row[field]])));
  const output = fields.length === 0 ? '' : format === 'json' ? JSON.stringify(rows, null, 2) : toCsv(rows);

  return (
    <ToolLayout
      toolId="fake-data-generator"
      title="Fake Data Generator"
      description="Make names, emails, dates and more to test with. No real people."
      actions={
        <button className="btn btn-primary" onClick={() => setData(fakeRows(FIELDS, count))}>
          <RefreshCw size={16} />
          <span>Make new data</span>
        </button>
      }
    >
      <div className="tool-side">
        <ToolPanel title="Settings">
          <div className="tool-form">
            <Segmented showLabel label="Format" options={{ json: 'JSON', csv: 'CSV' }} value={format} onChange={setFormat} />
            <NumberField
              label="Rows (up to 5000)"
              max={5000}
              value={count}
              onChange={(n) => {
                setCount(n);
                setData(fakeRows(FIELDS, n));
              }}
            />
            <fieldset className="check-grid">
              <legend>Fields</legend>
              {FIELDS.map((field) => (
                <CheckField
                  key={field}
                  label={FAKE_FIELDS[field].label}
                  checked={fields.includes(field)}
                  // In the order of the list, not of the clicks
                  onChange={(checked) => setFields(FIELDS.filter((f) => (f === field ? checked : fields.includes(f))))}
                />
              ))}
            </fieldset>
          </div>
        </ToolPanel>
        <CodeEditor label="Data" value={output} readOnly downloadFilename={`fake-data.${format}`} placeholder="Choose at least one field." />
      </div>
    </ToolLayout>
  );
};
