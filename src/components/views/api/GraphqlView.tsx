import React, { useState, useMemo, useCallback } from 'react';
import {
  Layers,
  Play,
  Copy,
  Download,
  Check,
  Plus,
  FolderPlus,
  Trash2,
  RefreshCw,
  Search,
  Code,
  FileText,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Database,
} from 'lucide-react';
import { useWorkspace } from '@/hooks/useWorkspace';
import { useToast } from '@/hooks/useToast';
import { useConfirm } from '@/hooks/useConfirm';
import {
  executeGraphQL,
  fetchSchemaIntrospection,
  buildQueryForField,
} from '@/services/api/graphqlExecutor';
import type { GraphQLIntrospectionResult, GraphQLRequest, KeyValueParam } from '@/types/api';

const headersToText = (headers: KeyValueParam[] = []) =>
  headers.map((h) => `${h.enabled ? '' : '# '}${h.key}: ${h.value}`).join('\n');

/** One "Name: value" per line; a line starting with # is kept but not sent. */
const parseHeaders = (text: string): KeyValueParam[] =>
  text.split('\n').flatMap((line, i) => {
    const match = line.match(/^\s*(#?)\s*([^:\s]+)\s*:\s*(.*?)\s*$/);
    return match ? [{ id: `h-${i}`, key: match[2], value: match[3], enabled: !match[1] }] : [];
  });

export const GraphqlView: React.FC = () => {
  const {
    graphqlQueries,
    addGraphQLRequest,
    updateGraphQLRequest,
    deleteGraphQLRequest,
    activeEnvironment,
  } = useWorkspace();
  const { showToast } = useToast();
  const confirm = useConfirm();

  // Selected request
  const [selectedId, setSelectedId] = useState<string>(() => {
    return graphqlQueries[0]?.id || 'gql-countries-demo';
  });

  const activeReq = useMemo(() => {
    return graphqlQueries.find((q) => q.id === selectedId) || graphqlQueries[0];
  }, [graphqlQueries, selectedId]);

  // Working state
  const [name, setName] = useState(activeReq?.name || 'GraphQL Query');
  const [endpoint, setEndpoint] = useState(activeReq?.endpoint || 'https://countries.trevorblades.com/graphql');
  const [query, setQuery] = useState(activeReq?.query || 'query {\n  countries {\n    code\n    name\n  }\n}');
  const [variables, setVariables] = useState(activeReq?.variables || '{\n  \n}');
  const [headersText, setHeadersText] = useState(() => headersToText(activeReq?.headers));
  const [bottomTab, setBottomTab] = useState<'variables' | 'headers' | 'schema' | 'builder'>('variables');

  // Execution & Response State
  const [isLoading, setIsLoading] = useState(false);
  const [responseResult, setResponseResult] = useState<{
    status: number;
    statusText: string;
    timeMs: number;
    sizeBytes: number;
    data?: any;
    errors?: any[];
    httpError?: string;
  } | null>(null);

  // Introspection & Schema Explorer State
  const [isIntrospecting, setIsIntrospecting] = useState(false);
  const [introspectionData, setIntrospectionData] = useState<GraphQLIntrospectionResult | null>(null);
  const [schemaSearch, setSchemaSearch] = useState('');
  const [expandedTypes, setExpandedTypes] = useState<Record<string, boolean>>({});

  // View mode
  const [viewMode, setViewMode] = useState<'pretty' | 'raw'>('pretty');
  const [hasCopied, setHasCopied] = useState(false);

  const loadQuery = (target: GraphQLRequest) => {
    setSelectedId(target.id);
    setName(target.name);
    setEndpoint(target.endpoint);
    setQuery(target.query);
    setVariables(target.variables || '{\n  \n}');
    setHeadersText(headersToText(target.headers));
  };

  const handleSelectQuery = (id: string) => {
    const target = graphqlQueries.find((q) => q.id === id);
    if (target) loadQuery(target);
  };

  // Execute query handler
  const handleExecute = useCallback(async () => {
    if (!endpoint.trim()) {
      showToast('Please provide a GraphQL endpoint URL', 'warning', 2500);
      return;
    }

    setIsLoading(true);
    try {
      const res = await executeGraphQL(endpoint, query, variables, parseHeaders(headersText), activeEnvironment);
      setResponseResult(res);

      if (res.errors && res.errors.length > 0) {
        showToast(`GraphQL responded with ${res.errors.length} error(s)`, 'warning', 2500);
      } else if (res.status >= 200 && res.status < 300) {
        showToast(`GraphQL query succeeded (${res.timeMs}ms)`, 'success', 2000);
      } else {
        showToast(`HTTP Error ${res.status}: ${res.statusText}`, 'error', 3000);
      }
    } catch (err: any) {
      setResponseResult({
        status: 0,
        statusText: 'Network / CORS Error',
        timeMs: 0,
        sizeBytes: 0,
        httpError: err.message || 'Failed to fetch from endpoint. Ensure CORS headers are enabled.',
      });
      showToast(err.message || 'GraphQL execution failed', 'error', 3000);
    } finally {
      setIsLoading(false);
    }
  }, [endpoint, query, variables, headersText, activeEnvironment, showToast]);

  // Keyboard shortcut Ctrl/Cmd + Enter
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleExecute();
      }
    },
    [handleExecute]
  );

  // Introspection fetch
  const handleFetchIntrospection = async () => {
    setIsIntrospecting(true);
    try {
      const schema = await fetchSchemaIntrospection(endpoint, parseHeaders(headersText), activeEnvironment);
      setIntrospectionData(schema);
      showToast(`Introspection schema loaded (${schema.types.length} types)`, 'success', 2500);
      setBottomTab('schema');
    } catch (err: any) {
      showToast(err.message || 'Introspection disabled or endpoint unreachable', 'warning', 3000);
    } finally {
      setIsIntrospecting(false);
    }
  };

  const handleSave = () => {
    if (activeReq) {
      updateGraphQLRequest(activeReq.id, {
        name,
        endpoint,
        query,
        variables,
        headers: parseHeaders(headersText),
      });
      showToast('GraphQL query saved', 'success', 2000);
    }
  };

  const handleCreateNew = () => {
    const created = addGraphQLRequest({
      name: 'New GraphQL Query',
      endpoint: 'https://countries.trevorblades.com/graphql',
      query: 'query {\n  countries {\n    code\n    name\n  }\n}',
      variables: '{\n  \n}',
      headers: [],
    });
    loadQuery(created);
    showToast('New GraphQL query created', 'info', 2000);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (graphqlQueries.length <= 1) {
      showToast('Cannot delete the only query', 'warning', 2000);
      return;
    }
    if (!confirm('Delete this GraphQL query?')) return;
    deleteGraphQLRequest(id);
    const rem = graphqlQueries.filter((q) => q.id !== id);
    if (rem.length > 0) handleSelectQuery(rem[0].id);
    showToast('GraphQL query removed', 'info', 2000);
  };

  // Formatted response
  const prettyResponse = useMemo(() => {
    if (!responseResult) return '';
    const payload = responseResult.data !== undefined || responseResult.errors !== undefined
      ? { data: responseResult.data, errors: responseResult.errors }
      : { error: responseResult.httpError };
    return JSON.stringify(payload, null, 2);
  }, [responseResult]);

  const handleCopyResponse = () => {
    if (!responseResult) return;
    navigator.clipboard.writeText(prettyResponse);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
    showToast('Response copied to clipboard', 'success', 1500);
  };

  const handleDownloadResponse = () => {
    if (!responseResult) return;
    const blob = new Blob([prettyResponse], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `graphql-response-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Response downloaded', 'success', 1500);
  };

  // Filtered types for Schema Explorer
  const filteredTypes = useMemo(() => {
    if (!introspectionData?.types) return [];
    if (!schemaSearch.trim()) return introspectionData.types;
    const q = schemaSearch.toLowerCase();
    return introspectionData.types.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.fields && t.fields.some((f) => f.name.toLowerCase().includes(q)))
    );
  }, [introspectionData, schemaSearch]);

  const toggleTypeExpand = (typeName: string) => {
    setExpandedTypes((prev) => ({ ...prev, [typeName]: !prev[typeName] }));
  };

  // Click on a field in Query Builder to generate a query
  const handleSelectFieldInBuilder = (fieldName: string, typeName: string) => {
    const typeObj = introspectionData?.types.find((t) => t.name === typeName);
    const field = typeObj?.fields?.find((f) => f.name === fieldName);
    if (!field) return;

    const fragment = buildQueryForField(field, introspectionData?.types);
    const isMutation = typeName.toLowerCase().includes('mutation');
    const rootOp = isMutation ? 'mutation' : 'query';

    const newQueryDoc = `${rootOp} {\n  ${fragment}\n}`;
    setQuery(newQueryDoc);
    showToast(`Generated query for ${fieldName}`, 'success', 1500);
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
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                aria-label="Request name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderBottom: '1px dashed transparent',
                  padding: '1px 2px',
                }}
                onFocus={(e) => (e.target.style.borderBottom = '1px dashed var(--accent)')}
                onBlur={(e) => (e.target.style.borderBottom = '1px dashed transparent')}
              />
            </div>
          </div>
        </div>

        {/* Saved queries selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select
            aria-label="Saved request"
            value={selectedId}
            onChange={(e) => handleSelectQuery(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-input)',
              color: 'var(--text-primary)',
              fontSize: 13,
            }}
          >
            {graphqlQueries.map((q) => (
              <option key={q.id} value={q.id}>
                {q.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleCreateNew}
            className="btn btn-secondary"
          >
            <Plus size={16} /> New
          </button>
          <button
            onClick={handleSave}
            className="btn btn-secondary"
          >
            <FolderPlus size={16} /> Save
          </button>
          {graphqlQueries.length > 1 && (
            <button
              aria-label="Delete this request"
              onClick={(e) => handleDelete(selectedId, e)}
              className="btn btn-danger"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Endpoint URL Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          paddingBottom: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flex: 1,
            backgroundColor: 'var(--bg-input)',
            border: '1px solid var(--border-input)',
            borderRadius: 'var(--radius-md)',
            padding: '2px 12px',
          }}
        >
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              fontFamily: 'var(--font-mono)',
              color: 'var(--info)',
              marginRight: 8,
            }}
          >
            POST
          </span>
          <input
            type="text"
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            aria-label="GraphQL URL"
            placeholder="https://your-api.com/graphql or {{graphql_url}}"
            style={{
              flex: 1,
              backgroundColor: 'transparent',
              border: 'none',
              fontFamily: 'var(--font-mono)',
              fontSize: 13,
              color: 'var(--text-primary)',
              padding: '6px 0',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleExecute();
            }}
          />
        </div>

        <button
          onClick={handleFetchIntrospection}
          disabled={isIntrospecting}
          className="btn btn-secondary"
          title="Introspect GraphQL Schema"
        >
          {isIntrospecting ? <RefreshCw size={16} className="animate-spin" /> : <Database size={16} />}
          Schema
        </button>

        <button
          onClick={handleExecute}
          disabled={isLoading}
          className="btn btn-primary"
        >
          {isLoading ? (
            <>
              <RefreshCw size={16} className="animate-spin" /> Executing...
            </>
          ) : (
            <>
              <Play size={16} /> Execute
            </>
          )}
        </button>
      </div>

      {/* Main Split Panels */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
          flex: 1,
          overflow: 'hidden',
        }}
        className="split-panels framed"
      >
        {/* Left Side: Query Editor & Sub-panels */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            borderRight: '1px solid var(--border-subtle)',
            overflow: 'hidden',
          }}
        >
          {/* Query Document Area */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 12px',
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <span>GraphQL Document</span>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Ctrl+Enter to Run</span>
            </div>
            <textarea
             
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="query MyQuery { ... }"
              placeholder="query MyQuery { ... }"
              style={{
                flex: 1,
                width: '100%',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                border: 'none',
                padding: 12,
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                lineHeight: 1.5,
                resize: 'none',
              }}
            />
          </div>

          {/* Sub-panel Tabs (Variables, Headers, Schema Explorer, Query Builder) */}
          <div
            style={{
              height: 220,
              display: 'flex',
              flexDirection: 'column',
              borderTop: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                padding: '0 16px',
                gap: 20,
                overflowX: 'auto',
              }}
            >
              <button
                onClick={() => setBottomTab('variables')}
                className={`tab-btn ${bottomTab === 'variables' ? 'active' : ''}`}
              >
                Variables
              </button>
              <button
                onClick={() => setBottomTab('headers')}
                className={`tab-btn ${bottomTab === 'headers' ? 'active' : ''}`}
              >
                Headers
              </button>
              <button
                onClick={() => setBottomTab('schema')}
                className={`tab-btn ${bottomTab === 'schema' ? 'active' : ''}`}
              >
                Schema
              </button>
              <button
                onClick={() => setBottomTab('builder')}
                className={`tab-btn ${bottomTab === 'builder' ? 'active' : ''}`}
              >
                Builder
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
              {(bottomTab === 'variables' || bottomTab === 'headers') && (
                <textarea
                 
                  aria-label={bottomTab === 'headers' ? 'Request headers' : 'Query variables'}
                  value={bottomTab === 'headers' ? headersText : variables}
                  onChange={(e) => (bottomTab === 'headers' ? setHeadersText : setVariables)(e.target.value)}
                  placeholder={
                    bottomTab === 'headers' ? 'Authorization: Bearer {{token}}' : `{\n  "key": "value"\n}`
                  }
                  style={{
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-input)',
                    borderRadius: 'var(--radius-sm)',
                    padding: 12,
                    fontFamily: 'var(--font-mono)',
                    fontSize: 13,
                    resize: 'none',
                  }}
                />
              )}

              {bottomTab === 'schema' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, height: '100%' }}>
                  {!introspectionData ? (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '100%',
                        color: 'var(--text-muted)',
                        fontSize: 13,
                        gap: 8,
                      }}
                    >
                      <span>No schema loaded yet.</span>
                      <button
                        onClick={handleFetchIntrospection}
                        className="btn btn-primary btn-sm"
                      >
                        Introspect Endpoint
                      </button>
                    </div>
                  ) : (
                    <>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          backgroundColor: 'var(--bg-input)',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <Search size={16} style={{ color: 'var(--text-muted)' }} />
                        <input
                          type="text"
                          aria-label="Search schema types or fields"
                          placeholder="Search schema types or fields..."
                          value={schemaSearch}
                          onChange={(e) => setSchemaSearch(e.target.value)}
                          style={{
                            flex: 1,
                            backgroundColor: 'transparent',
                            border: 'none',
                            fontSize: 13,
                            color: 'var(--text-primary)',
                          }}
                        />
                      </div>

                      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {filteredTypes.map((t) => {
                          const isExpanded = !!expandedTypes[t.name];
                          return (
                            <div
                              key={t.name}
                              style={{
                                border: '1px solid var(--border-subtle)',
                                borderRadius: 'var(--radius-sm)',
                                backgroundColor: 'var(--bg-input)',
                                overflow: 'hidden',
                                fontSize: 13,
                              }}
                            >
                              <button
                                type="button"
                                className="row-button"
                                onClick={() => toggleTypeExpand(t.name)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '4px 8px',
                                  cursor: 'pointer',
                                  backgroundColor: isExpanded ? 'var(--bg-sunken)' : 'transparent',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                  <strong style={{ color: 'var(--accent)' }}>{t.name}</strong>
                                  <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>({t.kind})</span>
                                </div>
                                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                                  {t.fields?.length || 0} fields
                                </span>
                              </button>

                              {isExpanded && t.fields && (
                                <div style={{ padding: '4px 8px 6px 22px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                                  {t.fields.map((f) => (
                                    <div
                                      key={f.name}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        fontFamily: 'var(--font-mono)',
                                        fontSize: 13,
                                      }}
                                    >
                                      <span>{f.name}</span>
                                      <span style={{ color: 'var(--info)' }}>{f.type}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {bottomTab === 'builder' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, height: '100%' }}>
                  {!introspectionData ? (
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
                      Introspect endpoint first to enable the interactive Query Builder.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                        Click a root field below to auto-generate a valid query in the editor:
                      </span>
                      {(() => {
                        const rootQueryType = introspectionData.types.find(
                          (t) => t.name === (introspectionData.queryType || 'Query')
                        );
                        if (!rootQueryType || !rootQueryType.fields) {
                          return <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Root Query type not found</span>;
                        }
                        return (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                            {rootQueryType.fields.map((field) => (
                              <button
                                key={field.name}
                                onClick={() => handleSelectFieldInBuilder(field.name, rootQueryType.name)}
                                className="btn btn-subtle btn-sm"
                              >
                                <strong>{field.name}</strong>
                                <span style={{ color: 'var(--info)', fontSize: 13 }}>: {field.type}</span>
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Response Inspector */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: 'var(--bg-input)',
            overflow: 'hidden',
          }}
        >
          {/* Response Toolbar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Response</span>
              {responseResult && (
                <>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      padding: '1px 6px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor:
                        responseResult.status >= 200 && responseResult.status < 300
                          ? 'var(--success-subtle)'
                          : 'var(--danger-subtle)',
                      color:
                        responseResult.status >= 200 && responseResult.status < 300
                          ? 'var(--success)'
                          : 'var(--danger)',
                    }}
                  >
                    {responseResult.status} {responseResult.statusText}
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {responseResult.timeMs} ms
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {responseResult.sizeBytes} B
                  </span>
                </>
              )}
            </div>

            {responseResult && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  onClick={() => setViewMode(viewMode === 'pretty' ? 'raw' : 'pretty')}
                  className="btn btn-subtle btn-sm"
                >
                  {viewMode === 'pretty' ? <FileText size={16} /> : <Code size={16} />}
                  {viewMode === 'pretty' ? 'Raw View' : 'Pretty View'}
                </button>
                <button
                  onClick={handleCopyResponse}
                  className="btn btn-subtle btn-sm"
                >
                  {hasCopied ? <Check size={16} color="var(--success)" /> : <Copy size={16} />}
                  {hasCopied ? 'Copied' : 'Copy'}
                </button>
                <button
                  onClick={handleDownloadResponse}
                  className="btn btn-subtle btn-sm"
                  title="Download JSON Response"
                >
                  <Download size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Response Payload Viewer */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
            {responseResult ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
                {responseResult.errors && responseResult.errors.length > 0 && (
                  <div
                    style={{
                      padding: 10,
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--danger-subtle)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      fontSize: 13,
                    }}
                  >
                    <AlertTriangle size={16} color="var(--danger)" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong style={{ color: 'var(--danger)' }}>GraphQL Query Errors:</strong>
                      <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                        {responseResult.errors.map((err, idx) => (
                          <li key={idx} style={{ color: 'var(--text-primary)', marginTop: 2 }}>
                            {err.message || JSON.stringify(err)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <pre
                 
                  style={{
                    flex: 1,
                    margin: 0,
                    padding: 12,
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 13,
                    color: 'var(--text-primary)',
                    overflowX: 'auto',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {prettyResponse}
                </pre>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: 'var(--text-muted)',
                  fontSize: 13,
                  gap: 8,
                }}
              >
                <Layers size={32} style={{ opacity: 0.4 }} />
                <span>No response yet</span>
                <span style={{ fontSize: 13 }}>Press Execute, or Ctrl+Enter in the query</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
