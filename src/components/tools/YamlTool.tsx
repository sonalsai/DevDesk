import React, { useMemo, useState } from 'react';
import { ToolLayout } from '../common/ToolLayout';
import { CodeEditor } from '../common/CodeEditor';
import { AlertTriangle, CheckCircle, Eye, EyeOff, FileCode } from 'lucide-react';
import {
  validateYaml,
  formatYaml,
  jsonToYaml,
  buildConfigTree,
  type ConfigTreeNode,
} from '../../services/config/yamlService';

const EXAMPLES: Record<string, string> = {
  'App config': `# Example settings
app:
  name: my-api
  port: 8080
database:
  host: localhost
  password: change-me
`,
  'Kubernetes deployment': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: my-api
  template:
    metadata:
      labels:
        app: my-api
    spec:
      containers:
        - name: my-api
          image: node:22-alpine
          ports:
            - containerPort: 3000
`,
  'GitHub Actions': `name: CI
on:
  push:
    branches: [main]
  pull_request:
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
`,
};

const isJson = (text: string) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

export const YamlTool: React.FC = () => {
  const [input, setInput] = useState(EXAMPLES['App config']);
  const [output, setOutput] = useState<'json' | 'yaml' | 'tree'>('json');
  const [showSecrets, setShowSecrets] = useState(false);

  // JSON is also valid YAML, so one input box takes both
  const parsed = useMemo(() => validateYaml(input), [input]);
  const tree = useMemo(
    () => (output === 'tree' && parsed.isValid && parsed.data ? buildConfigTree(parsed.data) : []),
    [output, parsed]
  );

  let result = '';
  if (parsed.isValid && input.trim()) {
    if (output === 'json') result = parsed.jsonString ?? '';
    if (output === 'yaml') result = isJson(input) ? jsonToYaml(input) : formatYaml(input);
  }

  const renderNode = (node: ConfigTreeNode) => (
    <div key={node.path} style={{ marginLeft: 16, padding: '2px 0' }}>
      <span className="json-key">{node.key}: </span>
      {node.children ? (
        node.children.map(renderNode)
      ) : (
        <span>{node.isSecret && !showSecrets ? '••••••••' : String(node.value)}</span>
      )}
    </div>
  );

  return (
    <ToolLayout
      toolId="yaml-toolkit"
      title="YAML ↔ JSON"
      description="Check YAML, tidy it, or convert between YAML and JSON."
      icon={FileCode}
      actions={
        <>
          <div className="toolbar-group" role="group" aria-label="Output">
            {(['json', 'yaml', 'tree'] as const).map((kind) => (
              <button
                key={kind}
                className={`btn btn-sm ${output === kind ? 'btn-primary' : 'btn-secondary'}`}
                aria-pressed={output === kind}
                onClick={() => setOutput(kind)}
              >
                {{ json: 'To JSON', yaml: 'To YAML', tree: 'Tree' }[kind]}
              </button>
            ))}
          </div>
          <select
            aria-label="Load an example"
            value=""
            onChange={(e) => setInput(EXAMPLES[e.target.value])}
            style={{ fontSize: 12, padding: '4px 8px' }}
          >
            <option value="" disabled>
              Load an example...
            </option>
            {Object.keys(EXAMPLES).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </>
      }
    >
      <div
        role="status"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '7px 12px',
          borderRadius: 'var(--radius-md)',
          fontSize: 12.5,
          color: parsed.isValid ? 'var(--success)' : 'var(--danger)',
          backgroundColor: parsed.isValid ? 'var(--success-subtle)' : 'var(--danger-subtle)',
        }}
      >
        {parsed.isValid ? <CheckCircle size={14} /> : <AlertTriangle size={14} style={{ flexShrink: 0 }} />}
        <span>
          {parsed.isValid
            ? 'No errors found'
            : `Line ${parsed.error?.line}, column ${parsed.error?.column}: ${parsed.error?.message.split('\n')[0]}`}
        </span>
      </div>

      <div className="tool-split-container">
        <CodeEditor
          label="YAML or JSON"
          value={input}
          onChange={setInput}
          onClear={() => setInput('')}
          placeholder="Paste YAML or JSON here..."
        />
        {output === 'tree' ? (
          <div className="tool-panel">
            <div className="tool-panel-header">
              <span>Tree</span>
              <button className="btn btn-subtle btn-sm" onClick={() => setShowSecrets(!showSecrets)}>
                {showSecrets ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>{showSecrets ? 'Hide secrets' : 'Show secrets'}</span>
              </button>
            </div>
            <div className="tool-editor-area" style={{ overflow: 'auto' }}>
              {tree.map(renderNode)}
            </div>
          </div>
        ) : (
          <CodeEditor
            label={output === 'json' ? 'JSON' : 'YAML'}
            value={result}
            readOnly
            downloadFilename={output === 'json' ? 'config.json' : 'config.yaml'}
          />
        )}
      </div>
    </ToolLayout>
  );
};
