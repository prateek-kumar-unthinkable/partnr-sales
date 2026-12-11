import { ApiClient, type ApiClientOptions } from './core/client';
import { createMemoryTokenStore } from './core/tokens';
import { createEndpoints } from './generated/endpoints';
import { createMockTransport, type MockOptions, type MockTransport } from './mock';

export { ApiClient, type ApiClientOptions, type CallOptions, type RequestSpec } from './core/client';
export { ApiError, normaliseError } from './core/errors';
export { createMemoryTokenStore, type Tokens, type TokenStore } from './core/tokens';
export { createHttpTransport, NetworkError, type FileInput, type Transport, type TransportRequest, type TransportResponse } from './core/transport';
export { operations, type Operation } from './generated/catalog';
export type * from './generated/types';
export { createMockTransport, type MockControls, type MockOptions, type MockTransport } from './mock';

/** Builds the api object. Pass the mock transport today and the HTTP transport once a backend exists. */
export function createApi(options: ApiClientOptions) {
  const client = new ApiClient(options);
  const endpoints = createEndpoints(client);
  return {
    ...endpoints,
    client,
    session: {
      /** Sign in with mobile number, POC ID and OTP, and store the tokens. */
      async signIn(input: { phone_number: string; poc_id: string; otp: string }) {
        const result = await endpoints.auth.login(input);
        await options.tokens.set({ access: result.access_token, refresh: result.refresh_token });
        return result;
      },
      /** Blacklist the refresh token on the server and clear local tokens. Local tokens are cleared even if the call fails. */
      async signOut() {
        const tokens = await options.tokens.get();
        try { if (tokens) await endpoints.auth.logout({ refresh: tokens.refresh }); }
        finally { await options.tokens.set(null); }
      },
      async isSignedIn() { return (await options.tokens.get()) !== null; },
    },
  };
}

export type Api = ReturnType<typeof createApi>;

/** Convenience for development and tests: an api object wired to a fresh mock server. */
export function createMockApi(mockOptions: MockOptions = {}, clientOptions: Partial<ApiClientOptions> = {}): { api: Api; mock: MockTransport } {
  const mock = createMockTransport(mockOptions);
  const api = createApi({ tokens: createMemoryTokenStore(), ...clientOptions, transport: mock });
  return { api, mock };
}
