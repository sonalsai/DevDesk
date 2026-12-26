import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Copy,
  Download,
  Eye,
  EyeOff,
  GitCompare,
  Check,
  ShieldCheck,
  Layers,
  Search,
  FileCode,
  } from 'lucide-react';
import { useWorkspace } from '@/hooks';
import { useToast, useConfirm } from '@/hooks';
import type { Environment, EnvironmentVariable } from '../../../types/api';
import { compareEnvironments, exportDotEnvExample } from '../../../services/api/environmentService';
import {
  generateEnvExample,
  compareEnvFiles,
  stringifyEnvFile,
} from '../../../services/config/envFileService';
import type { EnvVariableEntry } from '../../../types/config';

export const EnvironmentsView: React.FC = () => {
  const {
    data,
    activeEnvironment,
    setActiveEnvironmentId,
    addEnvironment,
    updateEnvironment,
    deleteEnvironment,
    duplicateEnvironment,
    envFiles,
    saveEnvFile,
    deleteEnvFile,
  } = useWorkspace();

  const { showToast } = useToast();
  const confirm = useConfirm();
  const environments = data.environments || [];

  const [selectedEnvId, setSelectedEnvId] = useState<string>(
    environments.length > 0 ? (activeEnvironment?.id || environments[0].id) : ''
  );

  const [viewTab, setViewTab] = useState<'variables' | 'compare' | 'dotenv'>('variables');

  // .env Files State
  const [selectedEnvFileId, setSelectedEnvFileId] = useState<string>(
    envFiles && envFiles.length > 0 ? envFiles[0].id : ''
  );
  const [dotenvSearch, setDotenvSearch] = useState('');
  const [revealedDotenvKeys, setRevealedDotenvKeys] = useState<Record<string, boolean>>({});
  const [compareDotenvAId, setCompareDotenvAId] = useState<string>(
    envFiles && envFiles.length > 0 ? envFiles[0].id : ''
  );
  const [compareDotenvBId, setCompareDotenvBId] = useState<string>(
    envFiles && envFiles.length > 1 ? envFiles[1].id : ''
  );
  const [newDotenvKey, setNewDotenvKey] = useState('');
  const [newDotenvVal, setNewDotenvVal] = useState('');
  const [isAddingDotenvVar, setIsAddingDotenvVar] = useState(false);

  // Comparison State
  const [compareEnvAId, setCompareEnvAId] = useState<string>(
    environments[0]?.id || ''
  );
  const [compareEnvBId, setCompareEnvBId] = useState<string>(
    environments[1]?.id || environments[0]?.id || ''
  );
  const [revealComparisonSecrets, setRevealComparisonSecrets] = useState(false);

  // New Environment Inline Form
  const [isCreatingEnv, setIsCreatingEnv] = useState(false);
  const [newEnvName, setNewEnvName] = useState('');
  const [newEnvProjectId, setNewEnvProjectId] = useState('');

  // Unmasked secrets map for the active editor: { [varId: string]: boolean }
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});

  // Variable search filter
  const [searchFilter, setSearchFilter] = useState('');

  const currentEnv = environments.find((e) => e.id === selectedEnvId) || environments[0];
  const envA = environments.find((e) => e.id === compareEnvAId) || environments[0];
  const envB = environments.find((e) => e.id === compareEnvBId) || environments[1] || environments[0];

  const handleCreateEnvironment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEnvName.trim()) {
      showToast('Environment name is required', 'info');
      return;
    }

    const created = addEnvironment({
      name: newEnvName.trim(),
      projectId: newEnvProjectId || undefined,
      variables: [
        { id: `v-${Date.now()}-1`, key: 'base_url', value: 'https://api.example.com', isSecret: false, enabled: true },
      ],
    });

    setSelectedEnvId(created.id);
    setNewEnvName('');
    setNewEnvProjectId('');
    setIsCreatingEnv(false);
    showToast(`Environment "${created.name}" created`, 'success', 1500);
  };

  const handleDuplicate = (env: Environment) => {
    const dup = duplicateEnvironment(env.id);
    if (dup) {
      setSelectedEnvId(dup.id);
      showToast(`Duplicated "${env.name}"`, 'success', 1500);
    }
  };

  const handleAddVariable = () => {
    if (!currentEnv) return;
    const newVar: EnvironmentVariable = {
      id: `var-${Date.now()}`,
      key: '',
      value: '',
      isSecret: false,
      enabled: true,
    };
    updateEnvironment(currentEnv.id, {
      variables: [...currentEnv.variables, newVar],
    });
  };

  const handleUpdateVariable = (varId: string, updates: Partial<EnvironmentVariable>) => {
    if (!currentEnv) return;
    const updated = currentEnv.variables.map((v) => (v.id === varId ? { ...v, ...updates } : v));
    updateEnvironment(currentEnv.id, { variables: updated });
  };

  const handleDeleteVariable = (varId: string) => {
    if (!currentEnv) return;
    const updated = currentEnv.variables.filter((v) => v.id !== varId);
    updateEnvironment(currentEnv.id, { variables: updated });
  };

  const toggleSecretReveal = (varId: string) => {
    setRevealedSecrets((prev) => ({ ...prev, [varId]: !prev[varId] }));
  };

  const handleExportDotEnv = (includeSecrets = false) => {
    if (!currentEnv) return;
    const content = exportDotEnvExample(currentEnv, includeSecrets);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = includeSecrets ? `.env.${currentEnv.name.toLowerCase()}` : `.env.example`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(includeSecrets ? 'Exported .env with secrets' : 'Exported .env.example', 'success', 1500);
  };

  const diffItems = envA && envB ? compareEnvironments(envA, envB) : [];

  const filteredVariables = currentEnv
    ? currentEnv.variables.filter(
        (v) =>
          v.key.toLowerCase().includes(searchFilter.toLowerCase()) ||
          (!v.isSecret && v.value.toLowerCase().includes(searchFilter.toLowerCase()))
      )
    : [];

  return (
    <div className="view-container" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Top Header & Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`btn ${viewTab === 'variables' ? 'btn-on' : 'btn-secondary'}`}
            onClick={() => setViewTab('variables')}
          >
            <Layers size={16} />
            <span>Variables</span>
          </button>
          <button
            className={`btn ${viewTab === 'compare' ? 'btn-on' : 'btn-secondary'}`}
            onClick={() => setViewTab('compare')}
          >
            <GitCompare size={16} />
            <span>Compare</span>
          </button>
          <button
            className={`btn ${viewTab === 'dotenv' ? 'btn-on' : 'btn-secondary'}`}
            onClick={() => setViewTab('dotenv')}
          >
            <FileCode size={16} />
            <span>.env files</span>
          </button>
        </div>

        {viewTab === 'variables' && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={() => handleExportDotEnv(false)} title="Export .env.example">
              <Download size={16} />
              <span>Export .env.example</span>
            </button>
            <button className="btn btn-secondary" onClick={() => setIsCreatingEnv(true)}>
              <Plus size={16} />
              <span>New Environment</span>
            </button>
          </div>
        )}
      </div>

      {/* CREATE NEW ENVIRONMENT FORM */}
      {isCreatingEnv && (
        <form
          onSubmit={handleCreateEnvironment}
          className="card"
          style={{
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            backgroundColor: 'var(--bg-sunken)',
            border: '1px solid var(--accent)',
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 14 }}>Create Environment</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Environment Name *</label>
              <input
                type="text"
                aria-label="Environment name"
                placeholder="e.g. Staging, Production, Local Development"
                className="input-field"
                value={newEnvName}
                onChange={(e) => setNewEnvName(e.target.value)}
                autoFocus
              />
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Assign to Project (Optional)</label>
              <select
                aria-label="Project"
                className="input-select"
                value={newEnvProjectId}
                onChange={(e) => setNewEnvProjectId(e.target.value)}
              >
                <option value="">None (Global)</option>
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsCreatingEnv(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create Environment
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: VARIABLES MANAGER */}
      {viewTab === 'variables' && (
        <div className="split-panels" style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16, minHeight: '520px' }}>
          {/* Environments Sidebar */}
          <div
            className="card"
            style={{
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              background: 'var(--bg-surface)',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', paddingLeft: 4 }}>
              Environments ({environments.length})
            </span>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, overflowY: 'auto' }}>
              {environments.map((env) => {
                const isActive = activeEnvironment?.id === env.id;
                const isSelected = selectedEnvId === env.id;

                return (
                  <button
                    type="button"
                    className="row-button"
                    key={env.id}
                    onClick={() => setSelectedEnvId(env.id)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: isSelected ? 'var(--bg-sunken)' : 'transparent',
                      border: isSelected ? '1px solid var(--border-subtle)' : '1px solid transparent',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: isActive ? 'var(--success)' : 'var(--text-muted)',
                        }}
                      />
                      <span style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {env.name}
                      </span>
                    </div>

                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {env.variables.length} vars
                    </span>
                  </button>
                );
              })}

              {environments.length === 0 && (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No environments. Create Development to get started.
                </div>
              )}
            </div>
          </div>

          {/* Variables Table for Selected Environment */}
          <div
            className="card"
            style={{
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              background: 'var(--bg-surface)',
            }}
          >
            {currentEnv ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>{currentEnv.name}</h2>
                      {activeEnvironment?.id === currentEnv.id ? (
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'var(--success-subtle)',
                            color: 'var(--success)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Check size={16} /> Active in API Client
                        </span>
                      ) : (
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => {
                            setActiveEnvironmentId(currentEnv.id);
                            showToast(`"${currentEnv.name}" is now the active environment`, 'info', 1500);
                          }}
                        >
                          Set as Active
                        </button>
                      )}
                    </div>
                    {currentEnv.projectId && (
                      <span style={{ fontSize: 13, color: 'var(--accent)', display: 'inline-block', marginTop: 4 }}>
                        Linked to Project: {data.projects.find((p) => p.id === currentEnv.projectId)?.name || 'Project'}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-sm btn-primary" onClick={handleAddVariable}>
                      <Plus size={16} /> Add Variable
                    </button>
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => handleDuplicate(currentEnv)}
                      title="Duplicate environment"
                    >
                      <Copy size={16} />
                    </button>
                    {environments.length > 1 && (
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          if (confirm(`Delete environment "${currentEnv.name}"?`)) {
                            deleteEnvironment(currentEnv.id);
                            showToast('Environment deleted', 'info', 1500);
                          }
                        }}
                        title="Delete environment"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Privacy Badge Banner */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--info-subtle)',
                    border: '1px solid var(--info-subtle)',
                    fontSize: 13,
                    color: 'var(--text-secondary)',
                  }}
                >
                  <ShieldCheck size={16} style={{ color: 'var(--info)' }} />
                  <span>
                    Privacy Protected: Secret variables are masked with <code>••••••••</code> and never logged to history or exported without explicit permission.
                  </span>
                </div>

                {/* Filter and Table */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ position: 'relative', width: 220 }}>
                    <input
                      type="text"
                      aria-label="Search variables"
                      placeholder="Search variables..."
                      className="input-field"
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      style={{ height: 26, fontSize: 13, paddingLeft: 24 }}
                    />
                    <Search size={16} style={{ position: 'absolute', left: 7, top: 7, color: 'var(--text-muted)' }} />
                  </div>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    Referenced as: <code>{'{{variable_name}}'}</code>
                  </span>
                </div>

                {/* Variables Grid */}
                <div className="row-table" style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '32px 180px 1fr 90px 40px',
                      gap: 8,
                      padding: '6px 10px',
                      background: 'var(--bg-sunken)',
                      borderBottom: '1px solid var(--border-subtle)',
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span>Use</span>
                    <span>Variable Name</span>
                    <span>Initial / Current Value</span>
                    <span>Type</span>
                    <span>Action</span>
                  </div>

                  {filteredVariables.map((v) => {
                    const isRevealed = revealedSecrets[v.id] || false;

                    return (
                      <div
                        key={v.id}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '32px 180px 1fr 90px 40px',
                          gap: 8,
                          padding: '6px 10px',
                          alignItems: 'center',
                          borderBottom: '1px solid var(--border-subtle)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={v.enabled}
                          onChange={(e) => handleUpdateVariable(v.id, { enabled: e.target.checked })}
                          title="Enable/disable variable"
                        />

                        <input
                          type="text"
                          value={v.key}
                          onChange={(e) => handleUpdateVariable(v.id, { key: e.target.value })}
                          aria-label="VARIABLE_NAME"
                          placeholder="VARIABLE_NAME"
                          className="input-field"
                          style={{ height: 26, fontSize: 13, fontFamily: 'var(--font-mono)' }}
                        />

                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <input
                            type={v.isSecret && !isRevealed ? 'password' : 'text'}
                            value={v.value}
                            onChange={(e) => handleUpdateVariable(v.id, { value: e.target.value })}
                            aria-label="Value"
                            placeholder="Value"
                            className="input-field"
                            style={{ height: 26, fontSize: 13, fontFamily: 'var(--font-mono)', flex: 1 }}
                          />
                          {v.isSecret && (
                            <button
                              type="button"
                              className="btn-icon"
                              onClick={() => toggleSecretReveal(v.id)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                              title={isRevealed ? 'Hide Secret' : 'Reveal Secret'}
                            >
                              {isRevealed ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          )}
                        </div>

                        <label
                          style={{
                            fontSize: 13,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            cursor: 'pointer',
                            color: v.isSecret ? 'var(--warning)' : 'var(--text-secondary)',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={v.isSecret}
                            onChange={(e) => handleUpdateVariable(v.id, { isSecret: e.target.checked })}
                          />
                          Secret
                        </label>

                        <button
                          type="button"
                          className="btn-icon"
                          onClick={() => handleDeleteVariable(v.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                          title="Delete Variable"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}

                  {filteredVariables.length === 0 && (
                    <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                      No variables defined in this environment. Click "+ Add Variable" to define keys.
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                Select an environment from the list.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ENVIRONMENT COMPARISON */}
      {viewTab === 'compare' && (
        <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Compare:</span>
              <select
                aria-label="First environment"
                className="input-select"
                value={compareEnvAId}
                onChange={(e) => setCompareEnvAId(e.target.value)}
                style={{ width: 160 }}
              >
                {environments.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>vs</span>
              <select
                aria-label="Second environment"
                className="input-select"
                value={compareEnvBId}
                onChange={(e) => setCompareEnvBId(e.target.value)}
                style={{ width: 160 }}
              >
                {environments.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>

            <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={revealComparisonSecrets}
                onChange={(e) => setRevealComparisonSecrets(e.target.checked)}
              />
              <span>Reveal secret values in diff</span>
            </label>
          </div>

          <div className="row-table" style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '180px 1fr 1fr 120px',
                gap: 8,
                padding: '8px 12px',
                background: 'var(--bg-sunken)',
                borderBottom: '1px solid var(--border-subtle)',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-secondary)',
              }}
            >
              <span>Variable</span>
              <span>{envA?.name || 'Environment A'}</span>
              <span>{envB?.name || 'Environment B'}</span>
              <span>Status</span>
            </div>

            {diffItems.map((item) => {
              const displayValA = item.isSecret && !revealComparisonSecrets ? '••••••••' : item.valA ?? '—';
              const displayValB = item.isSecret && !revealComparisonSecrets ? '••••••••' : item.valB ?? '—';

              return (
                <div
                  key={item.key}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '180px 1fr 1fr 120px',
                    gap: 8,
                    padding: '8px 12px',
                    alignItems: 'center',
                    borderBottom: '1px solid var(--border-subtle)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 13,
                  }}
                >
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.key}</span>
                  <span style={{ color: item.valA !== undefined ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                    {displayValA}
                  </span>
                  <span style={{ color: item.valB !== undefined ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                    {displayValB}
                  </span>
                  <div>
                    {item.status === 'identical' && (
                      <span style={{ color: 'var(--success)', fontSize: 13, fontWeight: 600 }}>✓ Same</span>
                    )}
                    {item.status === 'different' && (
                      <span style={{ color: 'var(--warning)', fontSize: 13, fontWeight: 600 }}>≠ Different</span>
                    )}
                    {item.status === 'only_in_a' && (
                      <span style={{ color: 'var(--danger)', fontSize: 13, fontWeight: 600 }}>Missing in B</span>
                    )}
                    {item.status === 'only_in_b' && (
                      <span style={{ color: 'var(--danger)', fontSize: 13, fontWeight: 600 }}>Missing in A</span>
                    )}
                  </div>
                </div>
              );
            })}

            {diffItems.length === 0 && (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                No variables to compare.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: .ENV FILE TOOLS */}
      {viewTab === 'dotenv' && (
        <div className="split-panels" style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16, minHeight: '520px' }}>
          {/* Files Sidebar */}
          <div
            className="card"
            style={{
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              background: 'var(--bg-surface)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>
                .env Files ({envFiles.length})
              </span>
              <button
                className="btn btn-secondary"
                style={{ padding: '2px 6px', fontSize: 13 }}
                onClick={() => {
                  const name = prompt('Enter new .env file name (e.g. .env.local, .env.staging):', '.env.local');
                  if (name && name.trim()) {
                    saveEnvFile(name.trim(), '# New environment file\nPORT=3000\n');
                    showToast(`Created ${name.trim()}`, 'info');
                  }
                }}
              >
                <Plus size={16} />
                New
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto', flex: 1 }}>
              {envFiles.map((file) => {
                const isSelected = (selectedEnvFileId || envFiles[0]?.id) === file.id;
                return (
                  <div
                    key={file.id}
                    style={{
                      position: 'relative',
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: isSelected ? 'var(--bg-sunken)' : 'transparent',
                      border: isSelected ? '1px solid var(--accent)' : '1px solid transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 13,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <FileCode size={16} color={isSelected ? 'var(--accent)' : 'var(--text-secondary)'} />
                      <button
                        className="tool-card-open"
                        aria-current={isSelected ? 'true' : undefined}
                        onClick={() => setSelectedEnvFileId(file.id)}
                        style={{ fontWeight: isSelected ? 600 : 400 }}
                      >
                        {file.name}
                      </button>
                    </div>

                    {envFiles.length > 1 && (
                      <button
                        className="btn-icon tab-close"
                        title="Delete file"
                        aria-label={`Delete ${file.name}`}
                        onClick={() => {
                          if (confirm(`Delete ${file.name}?`)) {
                            deleteEnvFile(file.id);
                            showToast(`Deleted ${file.name}`, 'info');
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active .env File Editor & Actions */}
          {(() => {
            const activeFile = envFiles.find((f) => f.id === (selectedEnvFileId || envFiles[0]?.id)) || envFiles[0];
            if (!activeFile) {
              return (
                <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
                  No .env files available.
                </div>
              );
            }

            const activeVars = (activeFile.variables as EnvVariableEntry[]).filter((v: EnvVariableEntry) =>
              !dotenvSearch || v.key.toLowerCase().includes(dotenvSearch.toLowerCase())
            );

            const fileA = envFiles.find((f) => f.id === (compareDotenvAId || envFiles[0]?.id)) || envFiles[0];
            const fileB = envFiles.find((f) => f.id === (compareDotenvBId || envFiles[1]?.id || envFiles[0]?.id)) || envFiles[0];
            const comparedResults = compareEnvFiles(fileA.content, fileB.content);

            return (
              <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Header actions */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <FileCode size={18} color="var(--accent)" />
                    <span style={{ fontWeight: 600, fontSize: 15 }}>{activeFile.name}</span>
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      ({activeFile.variables.length} keys)
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      className="btn btn-secondary"
                      style={{ fontSize: 13, padding: '4px 10px' }}
                      onClick={() => {
                        const example = generateEnvExample(activeFile.content);
                        saveEnvFile('.env.example', example);
                        showToast('Generated and saved .env.example with sanitized values', 'info');
                      }}
                      title="Generate sanitized .env.example template"
                    >
                      Generate .env.example
                    </button>

                    <button
                      className="btn btn-secondary"
                      style={{ fontSize: 13, padding: '4px 10px' }}
                      onClick={() => {
                        navigator.clipboard.writeText(activeFile.content);
                        showToast(`Copied ${activeFile.name} to clipboard`, 'info');
                      }}
                    >
                      <Copy size={16} />
                      Copy
                    </button>

                    <button
                      className="btn btn-secondary"
                      style={{ fontSize: 13, padding: '4px 10px' }}
                      onClick={() => {
                        const blob = new Blob([activeFile.content], { type: 'text/plain' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = activeFile.name;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                        showToast(`Downloaded ${activeFile.name}`, 'info');
                      }}
                    >
                      <Download size={16} />
                      Download
                    </button>
                  </div>
                </div>

                {/* Submode Toolbar */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, maxWidth: 320 }}>
                    <Search size={16} color="var(--text-muted)" />
                    <input
                      type="text"
                      className="input-field"
                      aria-label="Filter keys in this .env file"
                      placeholder="Filter keys in this .env file..."
                      value={dotenvSearch}
                      onChange={(e) => setDotenvSearch(e.target.value)}
                      style={{ fontSize: 13, padding: '4px 8px' }}
                    />
                  </div>

                  <button
                    className="btn btn-primary"
                    style={{ fontSize: 13, padding: '4px 10px' }}
                    onClick={() => setIsAddingDotenvVar(!isAddingDotenvVar)}
                  >
                    <Plus size={16} />
                    Add Variable
                  </button>
                </div>

                {/* Inline Add Variable Form */}
                {isAddingDotenvVar && (
                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      padding: 10,
                      background: 'var(--bg-sunken)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      alignItems: 'center',
                    }}
                  >
                    <input
                      type="text"
                      aria-label="VARIABLE_KEY"
                      placeholder="VARIABLE_KEY"
                      className="input-field"
                      style={{ flex: 1, fontFamily: 'var(--font-mono, monospace)', fontSize: 13 }}
                      value={newDotenvKey}
                      onChange={(e) => setNewDotenvKey(e.target.value)}
                    />
                    <input
                      type="text"
                      aria-label="value"
                      placeholder="value"
                      className="input-field"
                      style={{ flex: 1, fontSize: 13 }}
                      value={newDotenvVal}
                      onChange={(e) => setNewDotenvVal(e.target.value)}
                    />
                    <button
                      className="btn btn-primary"
                      style={{ fontSize: 13 }}
                      onClick={() => {
                        if (!newDotenvKey.trim()) return;
                        const updated = [
                          ...activeFile.variables,
                          {
                            id: `var-${Date.now()}`,
                            key: newDotenvKey.trim().toUpperCase(),
                            value: newDotenvVal,
                            isSecret: /(password|secret|key|token|auth)/i.test(newDotenvKey),
                            isActive: true,
                          },
                        ];
                        saveEnvFile(activeFile.name, stringifyEnvFile(updated));
                        setNewDotenvKey('');
                        setNewDotenvVal('');
                        setIsAddingDotenvVar(false);
                        showToast(`Added ${newDotenvKey} to ${activeFile.name}`, 'info');
                      }}
                    >
                      Save
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ fontSize: 13 }}
                      onClick={() => setIsAddingDotenvVar(false)}
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {/* Variables List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, overflowY: 'auto', maxHeight: 340 }}>
                  {activeVars.map((v: EnvVariableEntry) => {
                    const isRevealed = Boolean(revealedDotenvKeys[v.key]);

                    return (
                      <div
                        key={v.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          background: 'var(--bg-surface)',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-subtle)',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 200 }}>
                          <code style={{ fontWeight: 600, fontSize: 13, color: 'var(--accent)' }}>
                            {v.key}
                          </code>
                          {v.isSecret && (
                            <span style={{ fontSize: 13, padding: '1px 5px', borderRadius: 'var(--radius-sm)', background: 'var(--warning-subtle)', color: 'var(--warning)' }}>
                              secret
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                          <code style={{ fontSize: 13, color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                            {v.isSecret && !isRevealed ? '••••••••••••' : v.value}
                          </code>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {v.isSecret && (
                            <button
                              className="btn btn-secondary"
                              style={{ padding: '2px 6px' }}
                              title={isRevealed ? 'Mask value' : 'Reveal value'}
                              onClick={() =>
                                setRevealedDotenvKeys((prev) => ({ ...prev, [v.key]: !prev[v.key] }))
                              }
                            >
                              {isRevealed ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          )}

                          <button
                            className="btn btn-secondary"
                            style={{ padding: '2px 6px' }}
                            title="Copy value"
                            onClick={() => {
                              navigator.clipboard.writeText(v.value);
                              showToast(`Copied ${v.key}`, 'info');
                            }}
                          >
                            <Copy size={16} />
                          </button>

                          <button
                            className="btn btn-secondary"
                            style={{ padding: '2px 6px', color: 'var(--danger)' }}
                            title="Delete variable"
                            onClick={() => {
                              const updated = (activeFile.variables as EnvVariableEntry[]).filter((item: EnvVariableEntry) => item.key !== v.key);
                              saveEnvFile(activeFile.name, stringifyEnvFile(updated));
                              showToast(`Deleted ${v.key}`, 'info');
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {activeVars.length === 0 && (
                    <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                      No variables match your filter in this file.
                    </div>
                  )}
                </div>

                {/* Compare .env section */}
                <div style={{ marginTop: 12, borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13 }}>
                      <GitCompare size={16} color="var(--accent)" />
                      <span>Compare .env Files (Secrets Stay Masked)</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <select
                        aria-label="First file"
                        className="input-select"
                        style={{ fontSize: 13, padding: '3px 8px' }}
                        value={compareDotenvAId || envFiles[0]?.id}
                        onChange={(e) => setCompareDotenvAId(e.target.value)}
                      >
                        {envFiles.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                      <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>vs</span>
                      <select
                        aria-label="Second file"
                        className="input-select"
                        style={{ fontSize: 13, padding: '3px 8px' }}
                        value={compareDotenvBId || envFiles[1]?.id || envFiles[0]?.id}
                        onChange={(e) => setCompareDotenvBId(e.target.value)}
                      >
                        {envFiles.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="row-table" style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 180, overflowY: 'auto' }}>
                    {comparedResults.map((item) => (
                      <div
                        key={item.key}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '180px 1fr 1fr 100px',
                          padding: '6px 10px',
                          fontSize: 13,
                          background: 'var(--bg-surface)',
                          borderRadius: 'var(--radius-sm)',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <code style={{ fontWeight: 600, color: 'var(--accent)' }}>{item.key}</code>
                        <span style={{ color: 'var(--text-secondary)' }}>{item.valA ?? '—'}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{item.valB ?? '—'}</span>
                        <div>
                          {item.status === 'same' && (
                            <span style={{ color: 'var(--success)', fontWeight: 600 }}>✓ Same</span>
                          )}
                          {item.status === 'different' && (
                            <span style={{ color: 'var(--warning)', fontWeight: 600 }}>≠ Different</span>
                          )}
                          {item.status === 'missing_in_b' && (
                            <span style={{ color: 'var(--danger)', fontWeight: 600 }}>Missing in B</span>
                          )}
                          {item.status === 'missing_in_a' && (
                            <span style={{ color: 'var(--danger)', fontWeight: 600 }}>Missing in A</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

