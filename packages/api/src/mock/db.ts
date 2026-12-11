import { fixtures } from '../generated/fixtures';

/* The mock's in-memory state. Shapes follow the sample responses in the API docs, so they are typed loosely on purpose. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = any;

export const clone = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)));
export const fixture = (id: string): Json => clone(fixtures[id]);

export interface MockUser {
  id: string;
  phone_number: string;
  poc_id: string;
  name: string;
  manager_name: string;
  /** When true, check-in is refused while the selfie checks fail (the planned per-SE rule). */
  punch_checks_enforced?: boolean;
}

export type VisitState = 'planned' | 'in_progress' | 'unable' | 'finished' | 'cancelled';
export interface MockVisit {
  visit_id: number;
  client_key: string | null;
  state: VisitState;
  mechanic: { id: string | null; name: string; shop_name: string };
  latitude: number | null;
  longitude: number | null;
  started_at: string | null;
  finished_at: string | null;
  photos: number;
  planned: boolean;
}

export const DEFAULT_USER: MockUser = {
  id: '5d1c2e7a-8f0b-4a6e-9c11-2f4b7a9e3d10',
  phone_number: '9876543210',
  poc_id: 'POC-GGN-0217',
  name: 'Test SE',
  manager_name: 'Test CM',
};

export function createDb(users: MockUser[]) {
  const plan = fixture('plan.get');
  // The docs sample has one finished visit. Add planned ones so a whole day can be played through.
  const template = plan.visits[0];
  const extra = [
    ['Sharma Motors', 'Vikram Sharma', 28.4612, 77.0331],
    ['Raj Auto Garage', 'Raj Verma', 28.4633, 77.0298],
    ['Singh Bike Point', 'Harpreet Singh', 28.4581, 77.0362],
    ['New Delhi Two Wheelers', 'Anil Yadav', 28.4667, 77.0405],
  ] as const;
  extra.forEach(([shop, name, lat, lng], i) => {
    plan.visits.push({
      ...clone(template), visit_id: template.visit_id + i + 1, status: 'pending', shop_name: shop, name,
      mechanic_id: `3f1c0c52-9a5e-4d7e-8b0a-1d2f6f0a7c${20 + i}`, phone_number: `98765000${30 + i}`,
      latitude: lat, longitude: lng, rank: i + 2, distance_km: Number((0.9 + i * 0.7).toFixed(1)),
    });
  });
  const visits = new Map<number, MockVisit>();
  for (const v of plan.visits) {
    visits.set(v.visit_id, {
      visit_id: v.visit_id, client_key: null, state: v.status === 'done' ? 'finished' : 'planned',
      mechanic: { id: v.mechanic_id, name: v.name, shop_name: v.shop_name }, latitude: v.latitude, longitude: v.longitude,
      started_at: null, finished_at: null, photos: 0, planned: true,
    });
  }
  const today = fixture('home.getToday');
  today.punch_in_at = null;
  today.visits = { done: 1, planned: plan.visits.length, pending: plan.visits.length - 1 };
  return {
    users,
    otps: new Map<string, { code: string; expiresAt: number }>(),
    wrongOtps: new Map<string, number>(),
    locked: new Set<string>(),
    access: new Map<string, { userId: string; expired: boolean }>(),
    refresh: new Map<string, { userId: string; blacklisted: boolean }>(),
    tokenSeq: 0,
    seq: 100_000,
    idempotency: new Map<string, { status: number; body: Json }>(),
    attendance: { open: null as null | { start_time: string }, checkedOutAt: null as string | null, break: null as null | { id: number; started_at: string }, breakMinutes: 0 },
    plan,
    today,
    skipped: new Map<string, Json>(),
    visits,
    cart: (() => { const c = fixture('cart.get'); return c; })(),
    orders: fixture('orders.listMine').results as Json[],
    leaves: fixture('leave.list') as Json[],
    inbox: fixture('inbox.list'),
    followups: fixture('followups.list'),
    threads: fixture('messages.listThreads'),
    messages: new Map<string, Json>(),
    disputes: fixture('incentives.listDisputes'),
    complaints: new Map<string, Json>(),
    mechanicRequests: fixture('mechanics.listRequests'),
    settings: fixture('settings.get'),
    searchHistory: fixture('catalog.getSearchHistory'),
  };
}
export type MockDb = ReturnType<typeof createDb>;
