import React, { useMemo, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { validateJson } from '@/services/jsonSchema';
import { CodeEditor } from '../common/CodeEditor';
import { ToolLayout } from '../common/ToolLayout';
import { ErrorNote, ToolPanel } from '../common/ToolParts';

const JSON_EXAMPLE = `{
  "name": "Ada Khan",
  "email": "ada@example.com",
  "age": "36",
  "roles": ["admin", 7]
}`;
const SCHEMA_EXAMPLE = `{
  "type": "object",
  "required": ["name", "email"],
  "properties": {
    "name": { "type": "string" },
    "email": { "type": "string", "format": "email" },
    "age": { "type": "integer", "minimum": 0 },
    "roles": {
      "type": "array",
      "items": { "type": "string" }
    }
  }
}`;

export const JsonSchemaValidator: React.FC = () => {
  const [json, setJson] = useState(JSON_EXAMPLE);
  const [schema, setSchema] = useState(SCHEMA_EXAMPLE);
  const isFilled = json.trim() !== '' && schema.trim() !== '';
  const { error, issues } = useMemo(() => (isFilled ? validateJson(json, schema) : {}), [json, schema, isFilled]) as ReturnType<typeof validateJson>;

  return (
    <ToolLayout toolId="json-schema-validator" title="JSON Schema Validator" description="Check JSON against a JSON Schema and see each problem.">
      <div className="tool-split-container">
        <CodeEditor label="JSON" value={json} onChange={setJson} onClear={() => setJson('')} placeholder="Paste the JSON to check..." />
        <CodeEditor label="Schema" value={schema} onChange={setSchema} onClear={() => setSchema('')} placeholder="Paste the JSON Schema..." />
      </div>
      <div role="status">
        {!isFilled && <p className="hint">Fill in both boxes to check the JSON.</p>}
        {error && <ErrorNote>{error}</ErrorNote>}
        {issues?.length === 0 && (
          <p className="note note-success">
            <CircleCheck size={16} aria-hidden="true" />
            <span>The JSON matches the schema.</span>
          </p>
        )}
        {issues && issues.length > 0 && (
          <ToolPanel title={`${issues.length} ${issues.length === 1 ? 'problem' : 'problems'}`}>
            <div className="table-scroll short" tabIndex={0} role="region" aria-label="Problems">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Where</th>
                    <th scope="col">What is wrong</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map(({ path, message }, i) => (
                    <tr key={i}>
                      <td>
                        <code>{path === '$' ? 'The whole JSON' : path}</code>
                      </td>
                      <td>{message}</td>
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
