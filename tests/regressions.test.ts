import { afterEach, describe, expect, it, vi } from 'vitest';
import { runBatchCollection } from '../src/services/api/collectionRunner';
import { parseCurlToRequest, generateCurlCommand } from '../src/services/api/curlParser';
import { parseOpenApiDocument, generateCollectionFromOpenApi } from '../src/services/api/openApiParser';
import { createSanitizedHistoryItem, executeApiRequest } from '../src/services/api/apiExecutor';
import { evaluateAssertion } from '../src/services/api/assertionRunner';
import { WebSocketManager } from '../src/services/api/webSocketManager';
import { formatYaml, jsonToYaml, validateYaml } from '../src/services/config/yamlService';
import { describeCron, nextRuns, parseCron } from '../src/services/cron';
import { parseLogLine } from '../src/services/logs/logService';
import { renderMarkdown } from '../src/services/markdown';
import { buildRoute, parseRoute } from '../src/services/route';
import { formatJson } from '../src/utils/json';
import { createPassword } from '../src/utils/password';
import {
  INITIAL_WORKSPACE,
  STORAGE_KEY,
  exportWorkspaceJSON,
  getDamagedCopy,
  loadWorkspaceData,
  migrateWorkspaceData,
  parseImportedWorkspace,
  saveWorkspaceData,
} from '../src/services/storage';
import type { ApiRequest, Environment } from '../src/types/api';

const request = (overrides: Partial<ApiRequest> = {}): ApiRequest => ({
  id: 'r',
  name: 'r',
  method: 'GET',
  url: 'https://api.test/x',
  params: [],
  headers: [],
  body: { type: 'none', rawText: '', jsonContent: '', formParams: [], multipartParams: [] },
  auth: { type: 'none' },
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

const environment: Environment = {
  id: 'e',
  name: 'e',
  variables: [{ id: '1', key: 'token', value: 'old', isSecret: true, enabled: true }],
  createdAt: '',
  updatedAt: '',
};

afterEach(() => vi.unstubAllGlobals());

describe('secrets', () => {
  it('leaves secrets out of an export, and keeps them when asked', () => {
    const data = structuredClone(INITIAL_WORKSPACE);
    data.apiRequests = [
      request({
        url: 'https://user:PW1@api.test/?api_key=PW2&page=2',
        headers: [{ id: 'h', key: 'X-API-Key', value: 'PW3', enabled: true }],
        auth: { type: 'bearer', bearerToken: 'PW4' },
        body: { type: 'json', rawText: '', jsonContent: '{"password":"PW5","name":"Ann"}', formParams: [], multipartParams: [] },
      }),
    ];
    data.environments = [{ ...environment, variables: [{ id: '1', key: 'x', value: 'PW6', isSecret: true, enabled: true }] }];
    data.envFiles = [{ id: 'f', name: '.env', content: 'DB_URL="PW7\nPW8"\nA=PW9', variables: [], updatedAt: '' }];

    const safe = exportWorkspaceJSON(data);
    expect(safe).not.toMatch(/PW\d/);
    expect(safe).toContain('page=2');
    expect(safe).toContain('Ann');
    expect(exportWorkspaceJSON(data, true).match(/PW\d/g)).toHaveLength(9);
  });

  it('keeps references to variables, which are not secrets', () => {
    const data = { ...INITIAL_WORKSPACE, apiRequests: [request({ auth: { type: 'bearer', bearerToken: '{{token}}' } })] };
    expect(exportWorkspaceJSON(data)).toContain('{{token}}');
  });

  it('leaves secrets out of request history', () => {
    const response = { status: 200, statusText: '', timeMs: 1, sizeBytes: 1, headers: {}, data: '', contentType: '', isError: false };
    const item = createSanitizedHistoryItem(
      request({ url: 'https://api.test/?token=PW1', headers: [{ id: 'h', key: 'Cookie', value: 'PW2', enabled: true }] }),
      response
    );
    expect(JSON.stringify(item)).not.toMatch(/PW\d/);
  });
});

describe('saved data', () => {
  const stubStorage = (store: Record<string, string>, setItem?: () => void) =>
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store[k] ?? null,
      setItem: setItem ?? ((k: string, v: string) => void (store[k] = v)),
      removeItem: (k: string) => void delete store[k],
    });

  it('keeps a copy of data it cannot read', () => {
    const damaged = '{"tasks":[{"id":"1","title":"mine"}],"snip';
    stubStorage({ [STORAGE_KEY]: damaged });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    saveWorkspaceData(loadWorkspaceData());
    expect(getDamagedCopy()).toBe(damaged);
  });

  it('reports a full storage instead of failing silently', () => {
    stubStorage({}, () => {
      throw new Error('QuotaExceededError');
    });
    expect(saveWorkspaceData(INITIAL_WORKSPACE)).toBe(false);
  });

  it('does not bring back deleted examples', () => {
    const migrated = migrateWorkspaceData({ ...INITIAL_WORKSPACE, apiCollections: [], apiRequests: [], mockEndpoints: [], envFiles: [] });
    expect([migrated.apiCollections, migrated.apiRequests, migrated.mockEndpoints, migrated.envFiles]).toEqual([[], [], [], []]);
  });

  it('only imports DevDesk backups', () => {
    expect(() => parseImportedWorkspace('{"hello":"world"}')).toThrow('not a DevDesk backup');
    expect(() => parseImportedWorkspace('null')).toThrow('not a DevDesk backup');
    expect(parseImportedWorkspace(exportWorkspaceJSON(INITIAL_WORKSPACE)).version).toBe(INITIAL_WORKSPACE.version);
  });

  it('points favorites at the tool that replaced a merged one', () => {
    const favorites = ['json-minifier', 'json-formatter'].map((targetId) => ({ id: targetId, type: 'tool', targetId, title: '' }));
    expect(migrateWorkspaceData({ favorites }).favorites.map((f) => f.targetId)).toEqual(['json-formatter']);
  });
});

describe('API client', () => {
  const stubFetch = (reply: (url: string) => Response) => {
    const calls: { url: string; headers: Record<string, string> }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      calls.push({ url, headers: init.headers as Record<string, string> });
      return reply(url);
    });
    return calls;
  };

  it('passes values from one request of a collection run to the next', async () => {
    const calls = stubFetch(() => new Response('{"token":"NEW"}', { headers: { 'content-type': 'application/json' } }));
    await runBatchCollection({
      collectionId: 'c',
      collectionName: 'c',
      delayBetweenRequestsMs: 0,
      environment,
      requests: [
        request({ extractions: [{ id: 'x', enabled: true, variableName: 'token', jsonPath: '$.token' }] }),
        request({ auth: { type: 'bearer', bearerToken: '{{token}}' } }),
      ],
    });
    expect(calls[1].headers.Authorization).toBe('Bearer NEW');
  });

  it('fails a collection run when a request without checks returns an error status', async () => {
    stubFetch(() => new Response('', { status: 404 }));
    const summary = await runBatchCollection({ collectionId: 'c', collectionName: 'c', requests: [request()], delayBetweenRequestsMs: 0 });
    expect(summary.failedRequests).toBe(1);
  });

  it('answers mock:// addresses without using the network', async () => {
    const calls = stubFetch(() => new Response(''));
    const response = await executeApiRequest({
      request: request({ url: 'mock://api/v1/users' }),
      mockEndpoints: INITIAL_WORKSPACE.mockEndpoints,
    });
    expect(response.status).toBe(200);
    expect(calls).toHaveLength(0);
  });

  it('does not pass an unknown check', () => {
    const response = { status: 200, statusText: '', timeMs: 1, sizeBytes: 1, headers: {}, data: '', contentType: '', isError: false };
    expect(evaluateAssertion({ id: '1', type: 'nope', enabled: true } as never, response).passed).toBe(false);
  });

  it.each([
    ['curl -XPOST https://a.b/x', { method: 'POST', url: 'https://a.b/x' }],
    ['curl --request=PUT --url https://a.b/x', { method: 'PUT', url: 'https://a.b/x' }],
    ['curl -o out.json https://a.b/x', { method: 'GET', url: 'https://a.b/x' }],
    ['curl https://a.b/x -d a=1 -d b=2', { method: 'POST', url: 'https://a.b/x' }],
  ])('imports %s', (command, expected) => {
    expect(parseCurlToRequest(command)).toMatchObject(expected);
  });

  it('exports cURL that the shell cannot expand', () => {
    const command = generateCurlCommand(request({ headers: [{ id: 'h', key: 'X', value: "$(whoami) it's", enabled: true }] }));
    expect(command).toContain(`'X: $(whoami) it'\\''s'`);
  });

  it('follows $ref in OpenAPI documents', () => {
    const { specification } = parseOpenApiDocument(
      JSON.stringify({
        openapi: '3.0.0',
        info: { title: 't', version: '1' },
        components: {
          schemas: { User: { type: 'object', properties: { name: { type: 'string' }, friend: { $ref: '#/components/schemas/User' } } } },
          parameters: { Limit: { name: 'limit', in: 'query', required: true, schema: { type: 'integer' } } },
        },
        paths: {
          '/users': {
            post: {
              parameters: [{ $ref: '#/components/parameters/Limit' }],
              requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
              responses: {},
            },
          },
        },
      })
    );
    const [generated] = generateCollectionFromOpenApi(specification).requests;
    expect(generated.params.map((p) => p.key)).toEqual(['limit']);
    expect(JSON.parse(generated.body.jsonContent)).toHaveProperty('name');
  });

  it('stays connected after a WebSocket reconnect', async () => {
    class FakeSocket {
      static OPEN = 1;
      readyState = 0;
      onopen?: () => void;
      onclose?: (e: object) => void;
      constructor() {
        setTimeout(() => {
          this.readyState = 1;
          this.onopen?.();
        }, 1);
      }
      send() {}
      close() {
        this.readyState = 3;
        setTimeout(() => this.onclose?.({ code: 1000, reason: '' }), 10); // the old socket closes late
      }
    }
    vi.stubGlobal('WebSocket', FakeSocket);
    const manager = new WebSocketManager();
    const statuses: string[] = [];
    manager.onStatusChange((s) => statuses.push(s));
    manager.connect('ws://a');
    await new Promise((r) => setTimeout(r, 5));
    manager.reconnect();
    await new Promise((r) => setTimeout(r, 40));
    expect(statuses.at(-1)).toBe('connected');
    expect(manager.send('hi')).toBeTruthy();
  });
});

describe('tools', () => {
  it('finds the next cron runs', () => {
    const from = new Date(2026, 0, 1, 10, 7); // a Thursday
    const next = (cron: string) => nextRuns(cron, 1, from)[0];
    expect(next('*/15 * * * *')).toEqual(new Date(2026, 0, 1, 10, 15));
    expect(next('0 9 * * 1-5')).toEqual(new Date(2026, 0, 2, 9, 0));
    expect(next('0 0 * * 7')).toEqual(new Date(2026, 0, 4)); // 7 is Sunday
    expect(next('0 0 13 * 5')).toEqual(new Date(2026, 0, 2)); // the 13th OR a Friday
    expect(next('0 0 29 2 *')).toEqual(new Date(2028, 1, 29));
    expect(nextRuns('0 0 30 2 *', 1, from)).toEqual([]);
  });

  it('rejects invalid cron expressions and explains valid ones', () => {
    for (const bad of ['60 * * * *', '* * * *', '*/0 * * * *', '5-1 * * * *', 'x * * * *']) expect(() => parseCron(bad)).toThrow();
    expect(describeCron('30 9 * * 1-5')).toBe('Runs at 9:30 AM, on Monday through Friday.');
    expect(describeCron('*/5 * * * *')).toBe('Runs every 5 minutes.');
  });

  it('never lets Markdown add scripts to the page', () => {
    const html = renderMarkdown('<img src=x onerror=alert(1)>\n\n[a](javascript:alert(1)) [b](https://x.y/"onclick="z) `<b>`');
    expect(html).not.toMatch(/<img|href="javascript|"onclick|<b>/);
    expect(renderMarkdown('# Hi\n\n- [x] **done**')).toContain('<h1>Hi</h1>');
  });

  it('keeps comments and every document when formatting YAML', () => {
    const text = '# note\na:   1\n---\nb: 2\n';
    expect(formatYaml(text)).toContain('# note');
    expect(formatYaml(text)).toMatch(/a: 1[\s\S]*---[\s\S]*b: 2/);
    expect(validateYaml(text).isValid).toBe(true);
  });

  it('never rounds long numbers', () => {
    const json = '{"id":1789012345678901234,"price":1.10,"n":5}';
    expect(formatJson(json, 0)).toBe(json);
    expect(jsonToYaml(json)).toContain('id: 1789012345678901234');
    expect(formatYaml('id: 1789012345678901234')).toContain('1789012345678901234');
    expect(validateYaml('id: 1789012345678901234\nn: 5').jsonString).toBe('{\n  "id": 1789012345678901234,\n  "n": 5\n}');
    expect(validateYaml('n: 5').data).toEqual({ n: 5 });
  });

  it('fills in shared YAML parts (<<: *name)', () => {
    expect(validateYaml('a: &b {x: 1, y: 1}\nc:\n  <<: *b\n  y: 2').data).toEqual({ a: { x: 1, y: 1 }, c: { x: 1, y: 2 } });
  });

  it('shows Markdown lists inside lists', () => {
    expect(renderMarkdown('- Fruit\n  - Apple\n  - Pear\n    long line\n- Bread')).toBe(
      '<ul><li>Fruit<ul><li>Apple</li><li>Pear\nlong line</li></ul></li><li>Bread</li></ul>'
    );
    expect(renderMarkdown('- a\n    \ntext')).toBe('<ul><li>a</li></ul>\n<p>text</p>');
    expect(renderMarkdown('1. One\n   - a\n2. Two')).toBe('<ol><li>One<ul><li>a</li></ul></li><li>Two</li></ol>');
  });

  it('reads the number levels and times of pino logs', () => {
    const entry = parseLogLine('{"level":50,"time":1798275607000,"name":"api","msg":"payment failed"}');
    expect(entry).toMatchObject({ level: 'ERROR', timestamp: '2026-12-26T09:00:07.000Z', source: 'api', message: 'payment failed' });
    expect(parseLogLine('{"level":"warn","time":"2026-12-26T09:00:00Z","msg":"x"}')).toMatchObject({ level: 'WARN', timestamp: '2026-12-26T09:00:00Z' });
  });

  it('puts every chosen kind of character in a password', () => {
    for (let i = 0; i < 300; i++) expect(createPassword(8, ['ABC', 'abc', '123', '!@#'])).toMatch(/^(?=.*[A-C])(?=.*[a-c])(?=.*[1-3])(?=.*[!@#]).{8}$/);
    expect(createPassword(8, [])).toBe('');
  });
});

it('turns pages into addresses and back', () => {
  expect(parseRoute(buildRoute('tool', 'a b/c'))).toEqual({ view: 'tool', id: 'a b/c' });
  expect(parseRoute('#/removed-page').view).toBe('dashboard');
  expect(parseRoute('#/%E0%A4%A').view).toBe('dashboard');
});
