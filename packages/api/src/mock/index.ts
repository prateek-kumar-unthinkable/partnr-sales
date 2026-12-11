import { NetworkError, type Transport, type TransportRequest, type TransportResponse } from '../core/transport';
import { operations, type Operation } from '../generated/catalog';
import { createDb, DEFAULT_USER, fixture, type Json, type MockDb, type MockUser } from './db';
import { handlers, Reply, v2Error, type Ctx } from './handlers';

export type { MockDb, MockUser } from './db';

export interface MockOptions {
  /** Fake latency in ms: a fixed number or a [min, max] range. Default [300, 1200]. */
  delay?: number | [number, number];
  /** Share of calls (0 to 1) that fail with a 500. Default 0. */
  errorRate?: number;
  /** Seed for the delay and error randomness, so runs repeat. Default 1. */
  seed?: number;
  /** Clock used for timestamps. Default: the real clock. */
  now?: () => Date;
  /** The OTP every sign-in accepts. Default "1234". */
  otp?: string;
  /** Reject calls without a valid access token. Default true. */
  requireAuth?: boolean;
  /** Check that required fields are present. Default true. */
  validate?: boolean;
  /** What a far-away visit check-in does. Default "warn". */
  checkInMode?: 'off' | 'warn' | 'block';
  maxDistanceM?: number;
  /** Visits shorter than this need a reason. Default 300. */
  shortVisitSecs?: number;
  /** Users who can sign in. Default: one test SE (9876543210 / POC-GGN-0217). */
  users?: MockUser[];
}

type Matcher = string | RegExp;
type Failure = number | { status: number; body?: unknown } | 'offline' | 'timeout';
export interface MockCall { id: string | null; method: string; path: string; status: number | 'network_error'; }

export interface MockControls {
  setDelay(delay: number | [number, number]): void;
  /** Slow one operation down (or speed it up), regardless of the general delay. */
  setDelayFor(match: Matcher, delay: number | [number, number] | null): void;
  /** While true, every call rejects with NetworkError("offline"). */
  setOffline(offline: boolean): void;
  setErrorRate(rate: number): void;
  /** Make the next `times` matching calls fail. Match by operation id ("orders.create") or a RegExp on "METHOD /path". */
  failNext(match: Matcher, failure: Failure, times?: number): void;
  /** Mark all issued access tokens expired, so the next call gets a 401 and the client must refresh. */
  expireAccessTokens(): void;
  /** Change settings such as checkInMode or otp at runtime. */
  configure(options: Partial<Pick<MockOptions, 'otp' | 'checkInMode' | 'maxDistanceM' | 'shortVisitSecs' | 'requireAuth' | 'validate'>>): void;
  /** Throw away all state and start from the seed data again. */
  reset(): void;
  /** Every request received, oldest first. */
  readonly calls: MockCall[];
  /** The in-memory state, for inspection or seeding. */
  readonly db: MockDb;
}

export interface MockTransport extends Transport { readonly controls: MockControls; }

const IDEMPOTENCY_FIELDS = ['idempotency_key', 'client_id', 'client_key', 'client_event_id', 'client_call_id', 'client_message_id', 'client_thread_id', 'client_request_id', 'client_ref', 'batch_id'];

interface Route { op: Operation; regex: RegExp; params: string[]; }
const routes: Route[] = operations.map(op => {
  const params: string[] = [];
  const pattern = op.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/<(\w+)>/g, (_m, name: string) => { params.push(name); return name === 'path' ? '(.+)' : '([^/]+)'; });
  return { op, regex: new RegExp(`^${pattern}$`), params };
}).sort((a, b) => a.params.length - b.params.length); // exact paths win over templates

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** 2026-12-11T10:42:07+05:30, the format used across the docs. */
function istIso(date: Date) {
  const shifted = new Date(date.getTime() + 330 * 60_000);
  return `${shifted.toISOString().slice(0, 19)}+05:30`;
}
const matches = (m: Matcher, op: Operation | null, req: TransportRequest) => (typeof m === 'string' ? op?.id === m : m.test(`${req.method} ${req.path}`));

/** An in-process stand-in for the whole backend: all operations in the API docs, with fake latency and failures. */
export function createMockTransport(options: MockOptions = {}): MockTransport {
  const users = options.users ?? [DEFAULT_USER];
  const settings = {
    otp: options.otp ?? '1234', checkInMode: options.checkInMode ?? 'warn', maxDistanceM: options.maxDistanceM ?? 100,
    shortVisitSecs: options.shortVisitSecs ?? 300, maxWrongOtps: 5,
    requireAuth: options.requireAuth ?? true, validate: options.validate ?? true,
  };
  const now = options.now ?? (() => new Date());
  let delay = options.delay ?? ([300, 1200] as [number, number]);
  let errorRate = options.errorRate ?? 0;
  let offline = false;
  let random = mulberry32(options.seed ?? 1);
  let db = createDb(users);
  const calls: MockCall[] = [];
  const failures: { match: Matcher; failure: Failure; left: number }[] = [];
  const delays: { match: Matcher; delay: number | [number, number] }[] = [];

  const wait = (d: number | [number, number], signal?: AbortSignal) => {
    const ms = Array.isArray(d) ? d[0] + random() * (d[1] - d[0]) : d;
    return new Promise<void>((resolve, reject) => {
      if (signal?.aborted) return reject(new NetworkError('aborted'));
      const timer = setTimeout(resolve, Math.max(0, ms));
      signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new NetworkError('aborted')); }, { once: true });
    });
  };

  function handle(op: Operation, params: Record<string, string>, req: TransportRequest): Reply {
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) headers[k.toLowerCase()] = v;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, Json>;
    const query = (req.query ?? {}) as Record<string, Json>;
    const fail = (status: number, code: string, message: string) => (op.v2 ? v2Error(status, code, message) : new Reply(status, { detail: message, code }));

    let user: MockUser | null = null;
    if (op.auth) {
      const token = (headers.authorization ?? '').replace(/^Bearer\s+/i, '');
      const session = db.access.get(token);
      if (session && !session.expired) user = users.find(u => u.id === session.userId) ?? null;
      if (!user && settings.requireAuth) {
        return new Reply(401, token ? { detail: 'Given token not valid for any token type', code: 'token_not_valid' } : { detail: 'Authentication credentials were not provided.' });
      }
    }

    const write = op.method !== 'GET';
    const key = headers['idempotency-key'] ?? IDEMPOTENCY_FIELDS.map(f => body[f]).find(v => v !== undefined);
    const replayKey = write && key !== undefined ? `${op.id}|${user?.id ?? ''}|${JSON.stringify(params)}|${String(key)}` : null;
    if (replayKey) {
      const seen = db.idempotency.get(replayKey);
      // A repeat returns the first result and changes nothing.
      if (seen) return new Reply(200, seen.body && typeof seen.body === 'object' && 'replayed' in seen.body ? { ...seen.body, replayed: true } : seen.body);
    }

    if (settings.validate && op.required.length) {
      const source = op.requiredIn === 'query' ? query : body;
      const missing = op.required.filter(f => source[f] === undefined || source[f] === null || source[f] === '');
      if (missing.length) {
        const fields = Object.fromEntries(missing.map(f => [f, ['This field is required.']]));
        return op.v2 ? v2Error(400, 'validation', `Missing: ${missing.join(', ')}`, { fields }) : new Reply(400, fields);
      }
    }

    const ctx: Ctx = { op, params, query, body, headers, db, user, now: now(), iso: (d?: Date) => istIso(d ?? now()), settings, sample: () => fixture(op.id) };
    const handler = handlers[op.id];
    let result: Json;
    try { result = handler ? handler(ctx) : ctx.sample(); }
    catch (error) { return fail(500, 'mock_handler_error', error instanceof Error ? error.message : 'Mock handler failed'); }
    const reply = result instanceof Reply ? result : new Reply(op.status, result);
    if (replayKey && reply.status < 300) db.idempotency.set(replayKey, { status: reply.status, body: reply.body });
    return reply;
  }

  const controls: MockControls = {
    setDelay(d) { delay = d; },
    setDelayFor(match, d) {
      const i = delays.findIndex(x => String(x.match) === String(match));
      if (i >= 0) delays.splice(i, 1);
      if (d !== null) delays.push({ match, delay: d });
    },
    setOffline(value) { offline = value; },
    setErrorRate(rate) { errorRate = rate; },
    failNext(match, failure, times = 1) { failures.push({ match, failure, left: times }); },
    expireAccessTokens() { for (const session of db.access.values()) session.expired = true; },
    configure(next) { Object.assign(settings, Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined))); },
    reset() { db = createDb(users); calls.length = 0; failures.length = 0; delays.length = 0; offline = false; random = mulberry32(options.seed ?? 1); },
    get calls() { return calls; },
    get db() { return db; },
  };

  return {
    controls,
    async send(req: TransportRequest): Promise<TransportResponse> {
      let op: Operation | null = null;
      let params: Record<string, string> = {};
      for (const route of routes) {
        if (route.op.method !== req.method) continue;
        const m = route.regex.exec(req.path);
        if (m) { op = route.op; params = Object.fromEntries(route.params.map((name, i) => [name, decodeURIComponent(m[i + 1])])); break; }
      }
      const log = (status: MockCall['status']) => { calls.push({ id: op?.id ?? null, method: req.method, path: req.path, status }); };
      const specific = delays.find(d => matches(d.match, op, req));
      await wait(specific ? specific.delay : delay, req.signal);
      if (offline) { log('network_error'); throw new NetworkError('offline'); }

      const planned = failures.find(f => f.left > 0 && matches(f.match, op, req));
      if (planned) {
        planned.left -= 1;
        if (planned.failure === 'offline' || planned.failure === 'timeout') { log('network_error'); throw new NetworkError(planned.failure); }
        const status = typeof planned.failure === 'number' ? planned.failure : planned.failure.status;
        const body = typeof planned.failure === 'object' && planned.failure.body !== undefined ? planned.failure.body
          : op?.v2 ? { error: { code: `forced_${status}`, message: `Forced ${status} from the mock.` } } : { detail: `Forced ${status} from the mock.` };
        log(status);
        return { status, headers: { 'content-type': 'application/json' }, body };
      }
      if (errorRate > 0 && random() < errorRate) {
        log(500);
        return { status: 500, headers: {}, body: { detail: 'Random server error from the mock.' } };
      }
      if (!op) {
        log(404);
        // Paths are matched exactly, including the trailing slash, as the docs warn the real server does.
        return { status: 404, headers: {}, body: { detail: 'Not found.' } };
      }
      const reply = handle(op, params, req);
      log(reply.status);
      return { status: reply.status, headers: { 'content-type': 'application/json' }, body: reply.body ?? null };
    },
  };
}
