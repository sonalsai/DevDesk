export interface UrlParts {
  protocol: string;
  username: string;
  password: string;
  host: string;
  port: string;
  path: string;
  query: [string, string][];
  /** The query as it was typed; used until `query` is edited */
  search: string;
  hash: string;
}

/** Splits a URL. "example.com" and "localhost:3000" work too. Null when it is not a URL. */
export function parseUrl(text: string): UrlParts | null {
  let address = text.trim();
  if (/^(localhost|[\w.-]+):\d+(?![^/?#])/.test(address)) address = `http://${address}`;
  else if (!/^[a-z][a-z\d+.-]*:/i.test(address)) address = `https://${address}`;
  try {
    const url = new URL(address);
    return {
      protocol: url.protocol.slice(0, -1),
      username: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      host: url.hostname,
      port: url.port,
      path: url.pathname,
      query: [...url.searchParams],
      search: url.search.slice(1),
      hash: url.hash.slice(1),
    };
  } catch {
    return null;
  }
}

/** Typed by hand, a part can hold characters that would end it too soon. What is encoded already stays as it is. */
const encodePart = (text: string, extra = '') => text.replace(new RegExp(`[^!-~]|[${extra}<>"]`, 'gu'), encodeURIComponent);

export function buildUrl({ protocol, username, password, host, port, path: typedPath, query, search, hash }: UrlParts): string {
  const path = encodePart(typedPath, '?#');
  const user = username || password ? `${encodeURIComponent(username)}${password ? `:${encodeURIComponent(password)}` : ''}@` : '';
  const site = host || path.startsWith('/') ? `//${host && user}${host}${host && port ? `:${port}` : ''}` : '';
  const slash = site && path && !path.startsWith('/') ? '/' : '';
  const params = search || new URLSearchParams(query.filter(([name, value]) => name || value)).toString();
  return `${protocol}:${site}${slash}${path}${params ? `?${params}` : ''}${hash ? `#${encodePart(hash)}` : ''}`;
}
