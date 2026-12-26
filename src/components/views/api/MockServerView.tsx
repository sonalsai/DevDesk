import React, { useState, useMemo } from 'react';
import {
  Plus,
  Play,
  Copy,
  Trash2,
  Check,
  Search,
  Sliders,
  RefreshCw,
  Send,
} from 'lucide-react';
import { useWorkspace } from '@/hooks/useWorkspace';
import { useToast } from '@/hooks/useToast';
import { useConfirm } from '@/hooks/useConfirm';
import { executeMockSimulation } from '@/services/api/mockServer';
import type { HttpMethod, MockScenario } from '@/types/api';

export const MockServerView: React.FC = () => {
  const {
    mockEndpoints,
    mockLogs,
    addMockEndpoint,
    updateMockEndpoint,
    deleteMockEndpoint,
    duplicateMockEndpoint,
    addMockLog,
    clearMockLogs,
    createNewTab,
    setActiveView,
  } = useWorkspace();
  const { showToast } = useToast();
  const confirm = useConfirm();

  // Selected endpoint
  const [selectedEndpointId, setSelectedEndpointId] = useState<string>(() => {
    return mockEndpoints[0]?.id || 'mock-users';
  });

  const activeEndpoint = useMemo(() => {
    return mockEndpoints.find((e) => e.id === selectedEndpointId) || mockEndpoints[0];
  }, [mockEndpoints, selectedEndpointId]);

  // Working state for active scenario editing
  const activeScenario = useMemo(() => {
    if (!activeEndpoint) return null;
    return (
      activeEndpoint.scenarios.find((s) => s.id === activeEndpoint.activeScenarioId) ||
      activeEndpoint.scenarios[0]
    );
  }, [activeEndpoint]);

  // Simulation test runner state
  const [testMethod, setTestMethod] = useState<HttpMethod>('GET');
  const [testPath, setTestPath] = useState('/api/v1/users');
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState<{
    status: number;
    statusText: string;
    headers: Record<string, string>;
    body: string;
    delayMs: number;
    matchedEndpointName: string;
  } | null>(null);

  // Filter for mock logs
  const [logSearch, setLogSearch] = useState('');
  const [hasCopied, setHasCopied] = useState(false);

  // Create new endpoint
  const handleCreateEndpoint = () => {
    const defaultScenario: MockScenario = {
      id: `sc-${Date.now()}`,
      name: '200 OK Default',
      status: 200,
      statusText: 'OK',
      headers: [{ id: 'h-1', key: 'Content-Type', value: 'application/json', enabled: true }],
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Success from mock endpoint', timestamp: Date.now() }, null, 2),
      delayMs: 50,
      isDefault: true,
    };

    const newEp = addMockEndpoint({
      name: 'New Mock Endpoint',
      method: 'GET',
      path: '/api/v1/resource',
      description: 'Local simulated route',
      enabled: true,
      scenarios: [defaultScenario],
      activeScenarioId: defaultScenario.id,
    });

    setSelectedEndpointId(newEp.id);
    setTestPath(newEp.path);
    setTestMethod(newEp.method);
    showToast('Mock endpoint created', 'success', 2000);
  };

  // Add scenario to active endpoint
  const handleAddScenario = () => {
    if (!activeEndpoint) return;
    const newSc: MockScenario = {
      id: `sc-${Date.now()}`,
      name: 'New Scenario',
      status: 200,
      statusText: 'OK',
      headers: [{ id: `h-${Date.now()}`, key: 'Content-Type', value: 'application/json', enabled: true }],
      contentType: 'application/json',
      body: JSON.stringify({ status: 'ok' }, null, 2),
      delayMs: 30,
      isDefault: false,
    };

    updateMockEndpoint(activeEndpoint.id, {
      scenarios: [...activeEndpoint.scenarios, newSc],
      activeScenarioId: newSc.id,
    });
    showToast('New scenario added', 'info', 1500);
  };

  // Update active scenario
  const handleUpdateActiveScenario = (updates: Partial<MockScenario>) => {
    if (!activeEndpoint || !activeScenario) return;
    const updatedScenarios = activeEndpoint.scenarios.map((s) =>
      s.id === activeScenario.id ? { ...s, ...updates } : s
    );
    updateMockEndpoint(activeEndpoint.id, {
      scenarios: updatedScenarios,
    });
  };

  // Switch active scenario
  const handleSelectScenario = (scId: string) => {
    if (!activeEndpoint) return;
    updateMockEndpoint(activeEndpoint.id, {
      activeScenarioId: scId,
    });
    showToast('Active mock scenario changed', 'info', 1500);
  };

  // Format active scenario JSON
  const handleFormatJson = () => {
    if (!activeScenario) return;
    try {
      const parsed = JSON.parse(activeScenario.body);
      handleUpdateActiveScenario({ body: JSON.stringify(parsed, null, 2) });
      showToast('JSON beautified', 'success', 1500);
    } catch {
      showToast('Invalid JSON syntax', 'warning', 2000);
    }
  };

  // Run simulation against local mock server
  const handleRunSimulation = async () => {
    setIsSimulating(true);
    try {
      const res = await executeMockSimulation(testMethod, testPath, mockEndpoints);

      setSimulationResult({
        status: res.status,
        statusText: res.statusText,
        headers: res.headers,
        body: res.body,
        delayMs: res.delayMs,
        matchedEndpointName: res.matchedEndpoint?.name || 'No Matching Endpoint (404)',
      });

      // Add to mock logs
      addMockLog({
        id: `mlog-${Date.now()}`,
        endpointId: res.matchedEndpoint?.id,
        method: testMethod,
        path: testPath,
        timestamp: new Date().toISOString(),
        status: res.status,
        timeMs: res.delayMs,
        headers: res.headers,
        query: {},
        body: res.body,
      });

      showToast(`Mock response: ${res.status} ${res.statusText}`, 'success', 2000);
    } catch (err: any) {
      showToast(err.message || 'Simulation error', 'error', 3000);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleOpenInClient = () => {
    createNewTab({
      name: activeEndpoint?.path === testPath ? activeEndpoint.name : `${testMethod} ${testPath}`,
      method: testMethod,
      url: `mock://${testPath.replace(/^\/+/, '')}`,
    });
    setActiveView('api-client');
  };

  // Copy body
  const handleCopyBody = () => {
    if (!activeScenario) return;
    navigator.clipboard.writeText(activeScenario.body);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
    showToast('Mock response body copied', 'success', 1500);
  };

  // Filter logs
  const filteredLogs = useMemo(() => {
    if (!logSearch.trim()) return mockLogs;
    const q = logSearch.toLowerCase();
    return mockLogs.filter((l) => l.path.toLowerCase().includes(q) || l.method.toLowerCase().includes(q));
  }, [mockLogs, logSearch]);

  const getMethodColor = (m: string) => {
    switch (m) {
      case 'GET':
        return 'var(--success)';
      case 'POST':
        return 'var(--info)';
      case 'PUT':
      case 'PATCH':
        return 'var(--warning)';
      case 'DELETE':
        return 'var(--danger)';
      default:
        return 'var(--text-muted)';
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
        overflow: 'hidden',
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 14,
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <p className="page-subtitle">Fake API responses that run inside this browser tab</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={handleCreateEndpoint}
            className="btn btn-primary"
          >
            <Plus size={16} /> New Endpoint
          </button>
        </div>
      </div>

      {/* Routes on the left; the open route, and a place to try it, on the right */}
      <div
          className="split-panels framed"
        style={{
          display: 'grid',
          gridTemplateColumns: '240px minmax(0, 1fr)',
          gridTemplateRows: 'minmax(0, 1fr) 270px',
          flex: 1,
          overflow: 'hidden',
        }}
      >
        {/* Left Column: Endpoints List */}
        <div
          className="mock-routes"
          style={{
            display: 'flex',
            flexDirection: 'column',
            borderRight: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              fontSize: 13,
              fontWeight: 600,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>Routes ({mockEndpoints.length})</span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {mockEndpoints.map((ep) => {
              const isSelected = ep.id === selectedEndpointId;
              return (
                <button
                  type="button"
                  className="row-button"
                  key={ep.id}
                  onClick={() => {
                    setSelectedEndpointId(ep.id);
                    setTestPath(ep.path);
                    setTestMethod(ep.method);
                  }}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: isSelected ? 'var(--bg-surface-hover)' : 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: getMethodColor(ep.method),
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {ep.method}
                      </span>
                      <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>{ep.name}</strong>
                    </div>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        backgroundColor: ep.enabled ? 'var(--success)' : 'var(--text-muted)',
                      }}
                      title={ep.enabled ? 'Route active' : 'Route disabled'}
                    />
                  </div>

                  <div
                    style={{
                      fontSize: 13,
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-secondary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {ep.path}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Column: Active Endpoint & Scenario Editor */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {activeEndpoint ? (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', padding: 16, gap: 16 }}>
              {/* Endpoint Meta */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: 'var(--bg-surface)',
                  padding: 10,
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <select
                  aria-label="Method"
                  value={activeEndpoint.method}
                  onChange={(e) => updateMockEndpoint(activeEndpoint.id, { method: e.target.value as HttpMethod })}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-input)',
                    color: getMethodColor(activeEndpoint.method),
                    fontWeight: 600,
                    fontFamily: 'var(--font-mono)',
                    fontSize: 13,
                  }}
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                  <option value="DELETE">DELETE</option>
                </select>

                <input
                  type="text"
                  value={activeEndpoint.path}
                  onChange={(e) => updateMockEndpoint(activeEndpoint.id, { path: e.target.value })}
                  placeholder="/api/v1/users/:id"
                  aria-label="Route path"
                  style={{
                    flex: '1 1 200px',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-input)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '6px 10px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 13,
                    color: 'var(--text-primary)',
                  }}
                />

                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', marginRight: 'auto' }}>
                  <input
                    type="checkbox"
                    checked={activeEndpoint.enabled}
                    onChange={(e) => updateMockEndpoint(activeEndpoint.id, { enabled: e.target.checked })}
                  />
                  <span>Enabled</span>
                </label>

                <button
                  onClick={() => duplicateMockEndpoint(activeEndpoint.id)}
                  className="btn btn-secondary"
                  title="Duplicate Endpoint"
                >
                  <Copy size={16} />
                </button>

                {mockEndpoints.length > 1 && (
                  <button
                    onClick={() => {
                      if (!confirm(`Delete mock route "${activeEndpoint.name}"?`)) return;
                      deleteMockEndpoint(activeEndpoint.id);
                      const rem = mockEndpoints.filter((e) => e.id !== activeEndpoint.id);
                      if (rem.length > 0) setSelectedEndpointId(rem[0].id);
                    }}
                    className="btn btn-danger"
                    title="Delete Endpoint"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              <input
                type="text"
                aria-label="Route name"
                className="input-field"
                value={activeEndpoint.name}
                onChange={(e) => updateMockEndpoint(activeEndpoint.id, { name: e.target.value })}
                placeholder="Route name"
              />

              {/* Scenarios Section */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  backgroundColor: 'var(--bg-surface)',
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
                    <Sliders size={16} style={{ color: 'var(--accent)' }} />
                    <span>Response Scenarios ({activeEndpoint.scenarios.length})</span>
                  </div>
                  <button
                    onClick={handleAddScenario}
                    className="btn btn-subtle btn-sm"
                  >
                    <Plus size={16} /> Add Scenario
                  </button>
                </div>

                {/* Scenario Badges */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {activeEndpoint.scenarios.map((sc) => {
                    const isActive = sc.id === activeEndpoint.activeScenarioId;
                    return (
                      <button
                        key={sc.id}
                        onClick={() => handleSelectScenario(sc.id)}
                        className={`btn btn-sm ${isActive ? 'btn-on' : 'btn-subtle'}`}
                      >
                        <span>{sc.status}</span>
                        <span>{sc.name}</span>
                        {isActive && <Check size={16} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Scenario Details Editor */}
              {activeScenario && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    backgroundColor: 'var(--bg-surface)',
                    padding: 12,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    flex: 1,
                  }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 8 }}>
                    <div>
                      <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                        Scenario Name
                      </label>
                      <input
                        aria-label="Scenario name"
                        type="text"
                        value={activeScenario.name}
                        onChange={(e) => handleUpdateActiveScenario({ name: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-input)',
                          color: 'var(--text-primary)',
                          fontSize: 13,
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                        Status Code
                      </label>
                      <input
                        aria-label="Status code"
                        type="number"
                        value={activeScenario.status}
                        min={200}
                        max={599}
                        onChange={(e) => handleUpdateActiveScenario({ status: parseInt(e.target.value, 10) || 200 })}
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-input)',
                          color: 'var(--text-primary)',
                          fontSize: 13,
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 13, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                        Delay (ms)
                      </label>
                      <input
                        aria-label="Delay in milliseconds"
                        type="number"
                        value={activeScenario.delayMs}
                        onChange={(e) => handleUpdateActiveScenario({ delayMs: parseInt(e.target.value, 10) || 0 })}
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-input)',
                          color: 'var(--text-primary)',
                          fontSize: 13,
                        }}
                      />
                    </div>
                  </div>

                  {/* Body Editor */}
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                        Response Body (JSON / Text)
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          onClick={handleFormatJson}
                          className="btn btn-subtle btn-sm"
                        >
                          Format JSON
                        </button>
                        <button
                          onClick={handleCopyBody}
                          className="btn btn-subtle btn-sm"
                        >
                          {hasCopied ? <Check size={16} color="var(--success)" /> : <Copy size={16} />}
                          Copy
                        </button>
                      </div>
                    </div>
                    <textarea
                      aria-label="Response body"
                     
                      value={activeScenario.body}
                      onChange={(e) => handleUpdateActiveScenario({ body: e.target.value })}
                      style={{
                        flex: 1,
                        minHeight: 180,
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-input)',
                        borderRadius: 'var(--radius-sm)',
                        padding: 12,
                        fontFamily: 'var(--font-mono)',
                        fontSize: 13,
                        color: 'var(--text-primary)',
                        resize: 'vertical',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
              Select or create a mock endpoint to configure responses
            </div>
          )}
        </div>

        {/* Below the editor: try the route, and what was called */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
            borderTop: '1px solid var(--border-subtle)',
            overflow: 'hidden',
          }}
        >
          {/* Top: Simulation Runner */}
          <div
            style={{
              padding: 16,
              borderRight: '1px solid var(--border-subtle)',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 600 }}>Try a route</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <select
                aria-label="Method"
                value={testMethod}
                onChange={(e) => setTestMethod(e.target.value as HttpMethod)}
                style={{
                  padding: '4px 6px',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-input)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 13,
                  fontWeight: 600,
                  color: getMethodColor(testMethod),
                }}
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>
              <input
                type="text"
                value={testPath}
                onChange={(e) => setTestPath(e.target.value)}
                aria-label="/api/v1/users"
                placeholder="/api/v1/users"
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-input)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 13,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                onClick={handleRunSimulation}
                disabled={isSimulating}
                className="btn btn-primary btn-sm"
              >
                {isSimulating ? <RefreshCw size={16} className="animate-spin" /> : <Play size={16} />}
                Test
              </button>
            </div>

            <button className="btn btn-secondary btn-sm" onClick={handleOpenInClient}>
              <Send size={16} />
              <span>Open in API Client</span>
            </button>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.4 }}>
              The API Client and collection runs can call these routes at{' '}
              <code>mock://{testPath.replace(/^\/+/, '')}</code>. Other apps cannot reach them.
            </div>

            {simulationResult && (
              <div
                style={{
                  padding: 8,
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 13,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontWeight: 600,
                      color: simulationResult.status < 400 ? 'var(--success)' : 'var(--danger)',
                    }}
                  >
                    {simulationResult.status} {simulationResult.statusText}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>{simulationResult.delayMs}ms</span>
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                  Matched: {simulationResult.matchedEndpointName}
                </div>
              </div>
            )}
          </div>

          {/* Bottom: Request Logs */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderBottom: '1px solid var(--border-subtle)',
                fontSize: 13,
                fontWeight: 600,
                gap: 6,
              }}
            >
              <span>Logs ({mockLogs.length})</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: 'var(--bg-input)',
                    padding: '2px 6px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-input)',
                  }}
                >
                  <Search size={16} style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    aria-label="Filter logs"
                    placeholder="Filter logs..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    style={{
                      border: 'none',
                      fontSize: 13,
                      backgroundColor: 'transparent',
                      color: 'var(--text-primary)',
                      width: 120,
                      padding: '3px 2px',
                    }}
                  />
                </div>
                <button
                  onClick={clearMockLogs}
                  disabled={mockLogs.length === 0}
                  className="btn-icon"
                  title="Clear Logs"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {mockLogs.length === 0 ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    color: 'var(--text-muted)',
                    fontSize: 13,
                  }}
                >
                  No calls yet
                </div>
              ) : (
                filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    style={{
                      padding: '6px 8px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 13,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span style={{ fontWeight: 600, color: getMethodColor(log.method) }}>{log.method}</span>
                        <span style={{ fontFamily: 'var(--font-mono)' }}>{log.path}</span>
                      </div>
                      <span
                        style={{
                          fontWeight: 600,
                          color: log.status >= 200 && log.status < 300 ? 'var(--success)' : 'var(--danger)',
                        }}
                      >
                        {log.status}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: 13 }}>
                      <span>{log.timeMs}ms</span>
                      <span>{log.timestamp.split('T')[1]?.substring(0, 8)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
