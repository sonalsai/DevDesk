import type { ApiRequest, KeyValueParam, WorkspaceData } from '../types';

const SENSITIVE_NAME =
  /authori[sz]ation|(^|[-_.])auth($|[-_.])|token|secret|passw|pwd|api[-_ ]?key|access[-_ ]?key|private[-_ ]?key|cookie|session|credential|signature|(^|[-_.])sig$|^key$/i;

export function isSensitiveName(name: string): boolean {
  return SENSITIVE_NAME.test(name.trim());
}

/** Blanks a secret, but keeps values that only point at a variable, e.g. "Bearer {{token}}". */
function redactValue(value: string): string {
  const literal = value.replace(/\{\{[^}]*\}\}/g, '').replace(/\b(bearer|basic|token)\b/gi, '');
  return literal.trim() ? '' : value;
}

function redactPairs<T extends KeyValueParam>(pairs: T[] | undefined): T[] {
  return (pairs || []).map((p) =>
    isSensitiveName(p.key || '') ? { ...p, value: redactValue(p.value || '') } : p
  );
}

/** Blanks secrets in the query string and removes user:password@ from the host. */
export function redactUrl(url: string): string {
  return (url || '')
    .replace(/(\/\/)[^/?#@]*@/, '$1')
    .replace(/([?&])([^=&#]+)=([^&#]*)/g, (match, sep, key, value) =>
      isSensitiveName(key) ? `${sep}${key}=${redactValue(value)}` : match
    );
}

/** Blanks string and number values stored under sensitive keys, without needing valid JSON. */
function redactJsonText(text: string): string {
  return (text || '').replace(
    /"((?:[^"\\]|\\.)+)"(\s*:\s*)("(?:[^"\\]|\\.)*"|-?\d[\d.eE+-]*)/g,
    (match, key, sep, value) => {
      if (!isSensitiveName(key)) return match;
      return `"${key}"${sep}"${value.startsWith('"') ? redactValue(value.slice(1, -1)) : ''}"`;
    }
  );
}

export function redactRequest<T extends Omit<ApiRequest, 'auth'> & Partial<Pick<ApiRequest, 'auth'>>>(
  request: T
): T {
  const { auth, body } = request;
  return {
    ...request,
    url: redactUrl(request.url),
    params: redactPairs(request.params),
    headers: redactPairs(request.headers),
    body: body && {
      ...body,
      jsonContent: redactJsonText(body.jsonContent),
      rawText: redactJsonText(body.rawText),
      formParams: redactPairs(body.formParams),
      multipartParams: redactPairs(body.multipartParams),
    },
    ...(auth && {
      auth: {
        ...auth,
        bearerToken: redactValue(auth.bearerToken || ''),
        basicPassword: redactValue(auth.basicPassword || ''),
        apiKeyValue: redactValue(auth.apiKeyValue || ''),
      },
    }),
  };
}

/** Blanks every value in .env text: any of them can hold a credential (DATABASE_URL, for example). */
function redactEnvText(content: string): string {
  return content
    .replace(/=\s*("[^"]*"|'[^']*')/g, '=') // quoted values can span lines
    .split('\n')
    .map((line) => line.replace(/=.*$/, '='))
    .filter((line) => !line.trim() || line.trim().startsWith('#') || line.includes('='))
    .join('\n');
}

/**
 * Copy of the workspace that is safe to share: variables marked secret, request auth, sensitive
 * headers/params/body fields and .env values are blanked. Free text (notes, snippets, logs) is not.
 */
export function redactWorkspace(data: WorkspaceData): WorkspaceData {
  return {
    ...data,
    environments: data.environments.map((env) => ({
      ...env,
      variables: env.variables.map((v) =>
        v.isSecret || isSensitiveName(v.key) ? { ...v, value: '' } : v
      ),
    })),
    apiRequests: data.apiRequests.map(redactRequest),
    apiHistory: data.apiHistory.map((item) => ({
      ...item,
      url: redactUrl(item.url),
      requestSnapshot: redactRequest(item.requestSnapshot),
    })),
    graphqlQueries: data.graphqlQueries?.map((q) => ({
      ...q,
      endpoint: redactUrl(q.endpoint),
      headers: redactPairs(q.headers),
      variables: redactJsonText(q.variables),
    })),
    webSocketConnections: data.webSocketConnections?.map((c) => ({
      ...c,
      url: redactUrl(c.url),
      headers: redactPairs(c.headers),
      messages: c.messages.map((m) => ({ ...m, data: redactJsonText(m.data) })),
    })),
    sseConnections: data.sseConnections?.map((c) => ({
      ...c,
      url: redactUrl(c.url),
      headers: redactPairs(c.headers),
      events: c.events.map((e) => ({ ...e, data: redactJsonText(e.data) })),
    })),
    envFiles: data.envFiles?.map((f) => ({
      ...f,
      content: redactEnvText(f.content),
      variables: f.variables.map((v) => ({ ...v, value: '' })),
    })),
  };
}
