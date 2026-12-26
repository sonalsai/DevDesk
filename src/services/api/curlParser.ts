import type { ApiRequest, HttpMethod, KeyValueParam, AuthConfig, Environment } from '../../types/api';
import { buildResolvedUrl, buildResolvedHeaders, buildResolvedBody } from './apiExecutor';

const ANSI_ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', a: '\x07', e: '\x1b' };

/** Splits a command into arguments the way a POSIX shell does, including bash's $'…' strings. */
function splitShellWords(command: string): string[] {
  const words: string[] = [];
  let word: string | null = null;
  let i = 0;

  while (i < command.length) {
    const c = command[i];

    if (c === "'") {
      const end = command.indexOf("'", i + 1);
      if (end === -1) throw new Error("Unclosed ' in the cURL command.");
      word = (word ?? '') + command.slice(i + 1, end);
      i = end + 1;
    } else if (c === '$' && command[i + 1] === "'") {
      word ??= '';
      i += 2;
      while (command[i] !== "'") {
        if (i >= command.length) throw new Error("Unclosed $' in the cURL command.");
        if (command[i] !== '\\') {
          word += command[i++];
          continue;
        }
        const code = command.slice(i + 1).match(/^(?:x([0-9a-f]{1,2})|u([0-9a-f]{1,4}))/i);
        if (code) {
          word += String.fromCharCode(parseInt(code[1] ?? code[2], 16));
          i += 1 + code[0].length;
        } else {
          const next = command[i + 1] ?? '';
          word += ANSI_ESCAPES[next] ?? next;
          i += 2;
        }
      }
      i++;
    } else if (c === '"') {
      word ??= '';
      i++;
      while (command[i] !== '"') {
        if (i >= command.length) throw new Error('Unclosed " in the cURL command.');
        if (command[i] === '\\' && /["\\$`\n]/.test(command[i + 1] ?? '')) {
          if (command[i + 1] !== '\n') word += command[i + 1];
          i += 2;
        } else {
          word += command[i++];
        }
      }
      i++;
    } else if (c === '\\') {
      if (command[i + 1] !== '\n') word = (word ?? '') + (command[i + 1] ?? '');
      i += 2;
    } else if (/\s/.test(c)) {
      if (word !== null) words.push(word);
      word = null;
      i++;
    } else {
      word = (word ?? '') + c;
      i++;
    }
  }
  if (word !== null) words.push(word);
  return words;
}

const SHORT_OPTIONS: Record<string, string> = {
  X: 'request', H: 'header', d: 'data', F: 'form', u: 'user', A: 'user-agent', e: 'referer', b: 'cookie',
  G: 'get', I: 'head',
};
/** Options we ignore but whose value must be skipped, so it isn't mistaken for the URL. */
const SHORT_WITH_VALUE = 'XHdFuAebocmxwTKDErCyYztPQUh';
const LONG_WITH_VALUE = new Set([
  'request', 'header', 'data', 'data-raw', 'data-binary', 'data-ascii', 'data-urlencode', 'json', 'form',
  'form-string', 'user', 'user-agent', 'referer', 'cookie', 'url', 'oauth2-bearer', 'output', 'cookie-jar',
  'max-time', 'connect-timeout', 'proxy', 'proxy-user', 'write-out', 'upload-file', 'config', 'dump-header',
  'cert', 'cert-type', 'key', 'key-type', 'pass', 'cacert', 'capath', 'ciphers', 'tls-max', 'pinnedpubkey',
  'range', 'continue-at', 'retry', 'retry-delay', 'retry-max-time', 'resolve', 'connect-to', 'interface',
  'limit-rate', 'max-redirs', 'max-filesize', 'noproxy', 'unix-socket', 'aws-sigv4', 'output-dir',
  'local-port', 'dns-servers', 'speed-limit', 'speed-time', 'time-cond', 'stderr', 'trace', 'trace-ascii',
]);

/** Yields [option, value] pairs; plain arguments come back as ['url', argument]. */
function* readOptions(words: string[]): Generator<[string, string]> {
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (word.startsWith('--')) {
      const eq = word.indexOf('=');
      const name = eq > -1 ? word.slice(2, eq) : word.slice(2);
      yield [name, eq > -1 ? word.slice(eq + 1) : LONG_WITH_VALUE.has(name) ? words[++i] ?? '' : ''];
    } else if (word.length > 1 && word.startsWith('-')) {
      // Short options can be joined together and to their value: -sXPOST
      for (let j = 1; j < word.length; j++) {
        const name = SHORT_OPTIONS[word[j]] ?? word[j];
        if (SHORT_WITH_VALUE.includes(word[j])) {
          yield [name, word.slice(j + 1) || (words[++i] ?? '')];
          break;
        }
        yield [name, ''];
      }
    } else {
      yield ['url', word];
    }
  }
}

const pair = (key: string, value: string): KeyValueParam => ({
  id: `kv-${Math.random().toString(36).substring(2, 10)}`,
  key,
  value,
  enabled: true,
});

const isJson = (text: string) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

/**
 * Parses a cURL command into an ApiRequest configuration.
 */
export function parseCurlToRequest(curlString: string): Partial<ApiRequest> {
  if (/^\s*curl(\.exe)?\s+\^"/i.test(curlString)) {
    throw new Error('This command is quoted for Windows cmd. Copy it as cURL (bash) instead.');
  }
  const [command, ...words] = splitShellWords(curlString.trim().replace(/\r\n/g, '\n'));
  if (!/^curl(\.exe)?$/i.test(command ?? '')) {
    throw new Error('Not a valid cURL command. Must begin with "curl".');
  }

  let url = '';
  let method = '';
  let auth: AuthConfig = { type: 'none' };
  let sendAsQuery = false;
  const headers: KeyValueParam[] = [];
  const data: string[] = [];
  const form: KeyValueParam[] = [];

  const setBasicAuth = (credentials: string) => {
    const [user, ...password] = credentials.split(':');
    auth = { type: 'basic', basicUsername: user, basicPassword: password.join(':') };
  };
  const addDefaultHeader = (key: string, value: string) => {
    if (!headers.some((h) => h.key.toLowerCase() === key.toLowerCase())) headers.push(pair(key, value));
  };

  for (const [name, value] of readOptions(words)) {
    switch (name) {
      case 'url':
        url ||= value;
        break;
      case 'request':
        method = value.toUpperCase();
        break;
      case 'head':
        method ||= 'HEAD';
        break;
      case 'get':
        sendAsQuery = true;
        break;
      case 'header': {
        const colon = value.indexOf(':');
        if (colon < 1) break;
        const key = value.slice(0, colon).trim();
        const content = value.slice(colon + 1).trim();
        const [, scheme, credentials] = content.match(/^(bearer|basic)\s+(.+)$/i) ?? [];
        if (key.toLowerCase() === 'authorization' && scheme?.toLowerCase() === 'bearer') {
          auth = { type: 'bearer', bearerToken: credentials };
        } else if (key.toLowerCase() === 'authorization' && scheme) {
          try {
            setBasicAuth(new TextDecoder().decode(Uint8Array.from(atob(credentials), (c) => c.charCodeAt(0))));
          } catch {
            headers.push(pair(key, content));
          }
        } else {
          headers.push(pair(key, content));
        }
        break;
      }
      case 'user':
        setBasicAuth(value);
        break;
      case 'oauth2-bearer':
        auth = { type: 'bearer', bearerToken: value };
        break;
      case 'user-agent':
        headers.push(pair('User-Agent', value));
        break;
      case 'referer':
        headers.push(pair('Referer', value));
        break;
      case 'cookie':
        headers.push(pair('Cookie', value));
        break;
      case 'json':
        data.push(value);
        addDefaultHeader('Content-Type', 'application/json');
        addDefaultHeader('Accept', 'application/json');
        break;
      case 'data':
      case 'data-raw':
      case 'data-binary':
      case 'data-ascii':
        data.push(value);
        break;
      case 'data-urlencode': {
        const eq = value.indexOf('=');
        data.push(
          eq > 0
            ? `${value.slice(0, eq)}=${encodeURIComponent(value.slice(eq + 1))}`
            : encodeURIComponent(value.slice(eq + 1))
        );
        break;
      }
      case 'form':
      case 'form-string': {
        const eq = value.indexOf('=');
        if (eq > 0) form.push(pair(value.slice(0, eq), value.slice(eq + 1)));
        break;
      }
    }
  }

  if (!url) throw new Error('No URL found in the cURL command.');

  const bodyText = data.join('&');
  if (sendAsQuery && bodyText) url += (url.includes('?') ? '&' : '?') + bodyText;
  const hasBody = !sendAsQuery && (data.length > 0 || form.length > 0);

  const contentType = headers.find((h) => h.key.toLowerCase() === 'content-type')?.value.toLowerCase();
  const isFormText = /^[^=&\s{}<>"]+=[^&\s]*(&[^=&\s]+=[^&\s]*)*$/.test(bodyText);
  let type: ApiRequest['body']['type'] = 'raw';
  if (!hasBody) type = 'none';
  else if (form.length > 0) type = 'multipart';
  else if (contentType?.includes('json') || (!contentType && isJson(bodyText))) type = 'json';
  else if (isFormText && (!contentType || contentType.includes('urlencoded'))) type = 'form-urlencoded';

  const query = url.includes('?') ? url.slice(url.indexOf('?') + 1).split('#')[0] : '';

  return {
    method: (method || (hasBody ? 'POST' : 'GET')) as HttpMethod,
    url,
    params: Array.from(new URLSearchParams(query), ([key, value]) => pair(key, value)),
    headers,
    body: {
      type,
      jsonContent: type === 'json' ? bodyText : '',
      rawText: type === 'raw' ? bodyText : '',
      formParams:
        type === 'form-urlencoded'
          ? Array.from(new URLSearchParams(bodyText), ([key, value]) => pair(key, value))
          : [],
      multipartParams: form,
    },
    auth,
  };
}

/** Quotes text so that a shell passes it on unchanged. */
const shellQuote = (text: string) => `'${text.replace(/'/g, `'\\''`)}'`;

/**
 * Generates an executable cURL command line string.
 */
export function generateCurlCommand(request: ApiRequest, environment?: Environment): string {
  const url = buildResolvedUrl(request, environment) || 'https://api.example.com';
  const body = buildResolvedBody(request, environment);

  const lines = [`curl -X ${request.method} ${shellQuote(url)}`];
  for (const [key, value] of Object.entries(buildResolvedHeaders(request, environment))) {
    lines.push(`  -H ${shellQuote(`${key}: ${value}`)}`);
  }
  if (body instanceof FormData) {
    body.forEach((value, key) => lines.push(`  --form-string ${shellQuote(`${key}=${value}`)}`));
  } else if (typeof body === 'string' && body) {
    // --data-raw, because -d would read a file when the text starts with @
    lines.push(`  --data-raw ${shellQuote(body)}`);
  }

  return lines.join(' \\\n');
}
