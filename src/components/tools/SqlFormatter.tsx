import React, { useMemo, useState } from 'react';
import { bigquery, formatDialect, mysql, postgresql, sql, sqlite, transactsql } from 'sql-formatter';
import { useWorkspace } from '@/hooks';
import { CodeEditor } from '../common/CodeEditor';
import { ToolLayout } from '../common/ToolLayout';
import { CheckField, ErrorNote } from '../common/ToolParts';

const EXAMPLE = `select u.id, u.name, count(o.id) as orders, sum(o.total) as spent from users u left join orders o on o.user_id = u.id where u.active = true and o.created_at > '2026-01-01' group by u.id, u.name having count(o.id) > 2 order by spent desc limit 20;`;

const DIALECTS = {
  postgresql: { label: 'PostgreSQL', dialect: postgresql },
  mysql: { label: 'MySQL', dialect: mysql },
  sqlite: { label: 'SQLite', dialect: sqlite },
  transactsql: { label: 'SQL Server', dialect: transactsql },
  bigquery: { label: 'BigQuery', dialect: bigquery },
  sql: { label: 'Standard SQL', dialect: sql },
};
type DialectName = keyof typeof DIALECTS;

export const SqlFormatter: React.FC = () => {
  const { tabSize } = useWorkspace().data.settings;
  const [input, setInput] = useState(EXAMPLE);
  const [name, setName] = useState<DialectName>('postgresql');
  const [uppercase, setUppercase] = useState(true);

  const { output, error } = useMemo(() => {
    try {
      return { output: formatDialect(input, { dialect: DIALECTS[name].dialect, keywordCase: uppercase ? 'upper' : 'preserve', tabWidth: tabSize }), error: '' };
    } catch (err) {
      return { output: '', error: (err as Error).message.split('\n')[0] };
    }
  }, [input, name, uppercase, tabSize]);

  return (
    <ToolLayout
      toolId="sql-formatter"
      title="SQL Formatter"
      description="Put a SQL query on tidy lines."
      actions={
        <>
          <label className="toolbar-field">
            <span>Database</span>
            <select value={name} onChange={(e) => setName(e.target.value as DialectName)}>
              {Object.entries(DIALECTS).map(([key, { label }]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <CheckField label="Uppercase keywords" checked={uppercase} onChange={setUppercase} />
        </>
      }
    >
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="tool-split-container">
        <CodeEditor label="SQL" value={input} onChange={setInput} onClear={() => setInput('')} placeholder="Paste a query..." />
        <CodeEditor label="Formatted" value={output} readOnly downloadFilename="query.sql" />
      </div>
    </ToolLayout>
  );
};
