export interface Tokens {
  access: string;
  refresh: string;
}

/** Where the session lives. The app supplies a secure-storage implementation. */
export interface TokenStore {
  get(): Promise<Tokens | null>;
  set(tokens: Tokens | null): Promise<void>;
}

export function createMemoryTokenStore(initial: Tokens | null = null): TokenStore {
  let current = initial;
  return {
    async get() { return current; },
    async set(tokens) { current = tokens; },
  };
}
