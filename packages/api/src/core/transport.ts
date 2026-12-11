export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type QueryPrimitive = string | number | boolean;
export type Query = Record<string, unknown>;

/** A file to upload. React Native style ({ uri, name, type }) or a Blob. */
export type FileInput = { uri: string; name: string; type: string } | Blob;

export interface TransportRequest {
  method: HttpMethod;
  /** Path starting with "/", without the base URL or query string. */
  path: string;
  query?: Query;
  headers: Record<string, string>;
  body?: unknown;
  bodyKind: 'none' | 'json' | 'multipart';
  signal?: AbortSignal;
}

export interface TransportResponse {
  status: number;
  headers: Record<string, string>;
  /** Parsed JSON body, or null when the response has none. */
  body: unknown;
}

/** The only thing that differs between the real backend and the mock. */
export interface Transport {
  /** Resolves for any HTTP status. Rejects with NetworkError when no response arrived. */
  send(request: TransportRequest): Promise<TransportResponse>;
}

export class NetworkError extends Error {
  readonly kind: 'offline' | 'timeout' | 'aborted' | 'unknown';
  constructor(kind: NetworkError['kind'], message?: string) {
    super(message ?? `Network error: ${kind}`);
    this.name = 'NetworkError';
    this.kind = kind;
  }
}

export function buildQuery(query?: Query): string {
  if (!query) return '';
  const parts: string[] = [];
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    const values = Array.isArray(value) ? value : [value];
    for (const v of values) parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

export interface HttpTransportOptions {
  baseUrl: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

/** Real transport. Used once a backend exists; nothing else in the app changes. */
export function createHttpTransport(options: HttpTransportOptions): Transport {
  const doFetch = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? 30_000;
  const base = options.baseUrl.replace(/\/+$/, '');
  return {
    async send(request) {
      const headers: Record<string, string> = { Accept: 'application/json', ...request.headers };
      let body: BodyInit | undefined;
      if (request.bodyKind === 'json' && request.body !== undefined) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(request.body);
      } else if (request.bodyKind === 'multipart') {
        const form = new FormData();
        for (const [key, value] of Object.entries((request.body ?? {}) as Record<string, unknown>)) {
          if (value === undefined || value === null) continue;
          const isFile = typeof value === 'object' && ('uri' in (value as object) || value instanceof Blob);
          // React Native's FormData accepts { uri, name, type } objects as files.
          form.append(key, isFile ? (value as Blob) : typeof value === 'object' ? JSON.stringify(value) : String(value));
        }
        body = form;
      }
      const controller = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
      const onAbort = () => controller.abort();
      request.signal?.addEventListener('abort', onAbort);
      try {
        const response = await doFetch(`${base}${request.path}${buildQuery(request.query)}`, {
          method: request.method, headers, body, signal: controller.signal,
        });
        const text = await response.text();
        let parsed: unknown = null;
        if (text) { try { parsed = JSON.parse(text); } catch { parsed = text; } }
        const responseHeaders: Record<string, string> = {};
        response.headers.forEach((value, key) => { responseHeaders[key.toLowerCase()] = value; });
        return { status: response.status, headers: responseHeaders, body: parsed };
      } catch (error) {
        if (timedOut) throw new NetworkError('timeout');
        if (request.signal?.aborted) throw new NetworkError('aborted');
        throw new NetworkError('offline', error instanceof Error ? error.message : undefined);
      } finally {
        clearTimeout(timer);
        request.signal?.removeEventListener('abort', onAbort);
      }
    },
  };
}
