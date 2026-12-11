import { ApiError } from './errors';
import type { TokenStore } from './tokens';
import type { HttpMethod, Query, Transport, TransportResponse } from './transport';

export interface CallOptions {
  /** Extra query parameters (for write calls that also take some, such as the cart). */
  query?: Query;
  headers?: Record<string, string>;
  /** Sent as the Idempotency-Key header. Calls that take the key in the body set it there instead. */
  idempotencyKey?: string;
  signal?: AbortSignal;
}

export interface RequestSpec extends CallOptions {
  /** Operation id from the catalogue, e.g. "visits.start". */
  id?: string;
  method: HttpMethod;
  path: string;
  body?: unknown;
  bodyKind?: 'none' | 'json' | 'multipart';
  /** False for the sign-in calls. Default true. */
  auth?: boolean;
}

export interface ApiClientOptions {
  transport: Transport;
  tokens: TokenStore;
  /** Value of the `source` header. The docs require "SalesApp" for the sales app. */
  source?: string;
  appVersion?: string;
  /** Called once when the session cannot be refreshed and the user must sign in again. */
  onSessionExpired?: () => void;
}

export class ApiClient {
  private refreshing: Promise<boolean> | null = null;
  constructor(private readonly options: ApiClientOptions) {}

  get tokens(): TokenStore { return this.options.tokens; }

  async request<T>(spec: RequestSpec): Promise<T> {
    const needsAuth = spec.auth !== false;
    let response = await this.send(spec, needsAuth);
    if (response.status === 401 && needsAuth) {
      // Refresh tokens are single use, so all callers share one refresh.
      const refreshed = await this.refresh();
      if (refreshed) response = await this.send(spec, true);
      else this.options.onSessionExpired?.();
    }
    if (response.status < 200 || response.status >= 300) throw new ApiError(response.status, response.body, spec.id);
    return response.body as T;
  }

  private async send(spec: RequestSpec, withAuth: boolean): Promise<TransportResponse> {
    const headers: Record<string, string> = { source: this.options.source ?? 'SalesApp', ...spec.headers };
    if (this.options.appVersion) headers.version = this.options.appVersion;
    if (spec.idempotencyKey) headers['Idempotency-Key'] = spec.idempotencyKey;
    if (withAuth) {
      const tokens = await this.options.tokens.get();
      if (tokens) headers.Authorization = `Bearer ${tokens.access}`;
    }
    const bodyKind = spec.bodyKind ?? (spec.body === undefined ? 'none' : 'json');
    return this.options.transport.send({ method: spec.method, path: spec.path, query: spec.query, headers, body: spec.body, bodyKind, signal: spec.signal });
  }

  /** Swaps the refresh token for a new pair. Returns false when the session is over. */
  refresh(): Promise<boolean> {
    if (!this.refreshing) {
      this.refreshing = this.doRefresh().finally(() => { this.refreshing = null; });
    }
    return this.refreshing;
  }

  private async doRefresh(): Promise<boolean> {
    const tokens = await this.options.tokens.get();
    if (!tokens) return false;
    const response = await this.options.transport.send({
      method: 'POST', path: '/ums/token/refresh/', headers: { source: this.options.source ?? 'SalesApp' },
      body: { refresh: tokens.refresh }, bodyKind: 'json',
    });
    if (response.status !== 200) {
      // Only a definite rejection ends the session; a server error keeps the tokens for a later retry.
      if (response.status === 400 || response.status === 401) await this.options.tokens.set(null);
      return false;
    }
    const body = response.body as { access: string; refresh?: string };
    // Store the new refresh token before anything else: the old one is now blacklisted.
    await this.options.tokens.set({ access: body.access, refresh: body.refresh ?? tokens.refresh });
    return true;
  }
}
