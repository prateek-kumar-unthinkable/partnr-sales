import type { Operation } from '../generated/catalog';
import { clone, fixture, type Json, type MockDb, type MockUser, type MockVisit } from './db';

export class Reply {
  constructor(readonly status: number, readonly body: Json) {}
}

export interface Ctx {
  op: Operation;
  params: Record<string, string>;
  query: Record<string, Json>;
  body: Record<string, Json>;
  headers: Record<string, string>;
  db: MockDb;
  user: MockUser | null;
  now: Date;
  /** Current time in the format the docs use, e.g. 2026-12-11T10:42:07+05:30. */
  iso: (date?: Date) => string;
  settings: { otp: string; checkInMode: 'off' | 'warn' | 'block'; maxDistanceM: number; shortVisitSecs: number; maxWrongOtps: number };
  /** The docs sample for this operation (a fresh copy). */
  sample: () => Json;
}
export type Handler = (c: Ctx) => Json | Reply;

/** Error in the new format: { error: { code, message, ... } }. */
export const v2Error = (status: number, code: string, message: string, extra: Json = {}) => new Reply(status, { error: { code, message, ...extra } });
const notFound = (c: Ctx) => (c.op.v2 ? v2Error(404, 'not_found', 'Not found.') : new Reply(404, { detail: 'Not found.' }));
const nextId = (db: MockDb) => ++db.seq;
const money = (n: number) => n.toFixed(2);

/* ---------- sign-in ---------- */
function issueTokens(db: MockDb, userId: string) {
  const n = ++db.tokenSeq;
  const access = `mock-access.${userId}.${n}`;
  const refresh = `mock-refresh.${userId}.${n}`;
  db.access.set(access, { userId, expired: false });
  db.refresh.set(refresh, { userId, blacklisted: false });
  return { access, refresh };
}
const matchUser = (c: Ctx) => c.db.users.find(u => u.phone_number === String(c.body.phone_number) && u.poc_id === String(c.body.poc_id));
const mismatch = () => v2Error(400, 'details_mismatch', 'Mobile number or POC ID is incorrect.');

const requestOtp: Handler = c => {
  const user = matchUser(c);
  if (!user) return mismatch();
  if (c.db.locked.has(user.phone_number)) return v2Error(423, 'account_locked', 'Account locked after wrong OTPs. Contact your Cluster Manager.', { locked_until: null });
  c.db.otps.set(user.phone_number, { code: c.settings.otp, expiresAt: c.now.getTime() + 300_000 });
  return c.sample();
};
const login: Handler = c => {
  const user = matchUser(c);
  if (!user) return mismatch();
  if (c.db.locked.has(user.phone_number)) return v2Error(423, 'account_locked', 'Account locked after wrong OTPs. Contact your Cluster Manager.', { locked_until: null });
  const otp = c.db.otps.get(user.phone_number);
  if (!otp || otp.expiresAt < c.now.getTime() || otp.code !== String(c.body.otp)) {
    const wrong = (c.db.wrongOtps.get(user.phone_number) ?? 0) + 1;
    c.db.wrongOtps.set(user.phone_number, wrong);
    if (wrong >= c.settings.maxWrongOtps) {
      c.db.locked.add(user.phone_number);
      return v2Error(423, 'account_locked', 'Account locked after wrong OTPs. Contact your Cluster Manager.', { locked_until: null });
    }
    return v2Error(400, 'invalid_otp', 'Wrong or expired OTP.', { attempts_left: c.settings.maxWrongOtps - wrong });
  }
  c.db.otps.delete(user.phone_number);
  c.db.wrongOtps.delete(user.phone_number);
  const t = issueTokens(c.db, user.id);
  return { access_token: t.access, refresh_token: t.refresh, user_id: user.id, profile: { poc_id: user.poc_id, name: user.name, manager_name: user.manager_name } };
};
const requestOtpLegacy: Handler = c => {
  c.db.otps.set(String(c.body.phone_number), { code: c.settings.otp, expiresAt: c.now.getTime() + 300_000 });
  return c.sample();
};
const loginLegacy: Handler = c => {
  const phone = String(c.body.phone_number);
  if ((c.body.otp === undefined) === (c.body.password === undefined)) return new Reply(400, { non_field_errors: ['Invalid Payload'] });
  const user = c.db.users.find(u => u.phone_number === phone);
  const otp = c.db.otps.get(phone);
  if (c.body.password !== undefined) return new Reply(400, { code: 'invalid_credentials', detail: 'Invalid credentials' });
  if (!otp || otp.expiresAt < c.now.getTime() || otp.code !== String(c.body.otp)) return new Reply(400, { code: 'invalid_otp', detail: 'Invalid OTP' });
  if (!user) return new Reply(400, { code: 'user_does_not_exist', detail: 'User is not registered' });
  c.db.otps.delete(phone);
  const t = issueTokens(c.db, user.id);
  return { access_token: t.access, refresh_token: t.refresh, user_id: user.id };
};
const refreshToken: Handler = c => {
  const entry = c.db.refresh.get(String(c.body.refresh));
  if (!entry || entry.blacklisted) return new Reply(401, { detail: 'Token is invalid or expired', code: 'token_not_valid' });
  entry.blacklisted = true; // rotation: a refresh token works once
  const t = issueTokens(c.db, entry.userId);
  return { access: t.access, refresh: t.refresh };
};
const logout: Handler = c => {
  const entry = c.db.refresh.get(String(c.body.refresh));
  if (!entry || entry.blacklisted) return new Reply(401, { detail: 'Token is invalid or expired', code: 'token_not_valid' });
  entry.blacklisted = true;
  return {};
};

/* ---------- attendance ---------- */
const checkIn: Handler = c => {
  const a = c.db.attendance;
  if (a.open) return new Reply(400, ['Already Checked In.']);
  const checks = { blink: c.body.check_blink, head_turn: c.body.check_head_turn, tshirt: c.body.check_tshirt };
  const failed = Object.entries(checks).filter(([, v]) => v === false || v === 'false').map(([k]) => k);
  const tries = Number(c.body.selfie_tries ?? 1);
  if (c.user?.punch_checks_enforced && failed.length && tries < 3) {
    return new Reply(400, { code: 'PUNCH_CHECKS_FAILED', failed, tries_left: 3 - tries });
  }
  const start_time = c.iso();
  a.open = { start_time }; a.checkedOutAt = null; a.break = null; a.breakMinutes = 0;
  c.db.today.punch_in_at = start_time;
  return { start_latitude: Number(c.body.start_latitude), start_longitude: Number(c.body.start_longitude), start_time };
};
const checkOut: Handler = c => {
  const a = c.db.attendance;
  if (!a.open) return new Reply(400, ['Not Checked In']);
  a.open = null; a.break = null; a.checkedOutAt = c.iso();
  return { end_latitude: Number(c.body.end_latitude), end_longitude: Number(c.body.end_longitude) };
};
const clockOf = (c: Ctx) => {
  const a = c.db.attendance; const k = c.sample();
  const worked = a.open ? Math.max(0, Math.round((c.now.getTime() - Date.parse(a.open.start_time)) / 60_000) - a.breakMinutes) : 0;
  // "not_started" and "done" are mock assumptions; the docs sample only shows "working" and "on_break".
  k.status = a.break ? 'on_break' : a.open ? 'working' : a.checkedOutAt ? 'done' : 'not_started';
  k.punched_in_at = a.open?.start_time ?? null; k.punched_out_at = a.checkedOutAt;
  k.on_break = !!a.break; k.break_started_at = a.break?.started_at ?? null;
  k.worked_minutes = worked; k.break_minutes = a.breakMinutes; k.remaining_minutes = Math.max(0, k.target_minutes - worked);
  k.server_time = c.iso();
  return k;
};
const setBreak: Handler = c => {
  const a = c.db.attendance;
  if (!a.open) return v2Error(409, 'not_checked_in', 'Start your day before taking a break.');
  const out = c.sample();
  if (c.body.action === 'start') {
    if (a.break) return v2Error(409, 'already_on_break', 'A break is already running.');
    a.break = { id: nextId(c.db), started_at: String(c.body.device_time ?? c.iso()) };
    Object.assign(out, { break_id: a.break.id, started_at: a.break.started_at, ended_at: null });
  } else if (c.body.action === 'end') {
    if (!a.break) return v2Error(409, 'not_on_break', 'No break is running.');
    const ended = String(c.body.device_time ?? c.iso());
    a.breakMinutes += Math.max(0, Math.round((Date.parse(ended) - Date.parse(a.break.started_at)) / 60_000));
    Object.assign(out, { break_id: a.break.id, started_at: a.break.started_at, ended_at: ended });
    a.break = null;
  } else return v2Error(400, 'validation', 'action must be start or end.', { fields: { action: ['Must be start or end.'] } });
  const k = clockOf(c);
  out.clock = { status: k.status, worked_minutes: k.worked_minutes, break_minutes: k.break_minutes, target_minutes: k.target_minutes };
  return out;
};

/* ---------- plan and visits ---------- */
const syncPlan = (db: MockDb) => {
  let done = 0;
  for (const row of db.plan.visits) {
    const v = db.visits.get(row.visit_id);
    if (v) row.status = v.state === 'finished' ? 'done' : v.state === 'planned' ? 'pending' : v.state;
    if (row.status === 'done') done++;
  }
  db.plan.done = done;
  db.today.visits = { done, planned: db.plan.visits.length, pending: db.plan.visits.filter((r: Json) => r.status === 'pending' || r.status === 'in_progress').length };
};
const skipTask: Handler = c => {
  const id = c.params.id;
  const [kind, ref] = id.split(':');
  const row = kind === 'visit' ? c.db.plan.visits.find((v: Json) => String(v.visit_id) === ref) : c.db.plan.calls.find((x: Json) => String(x.mechanic_id) === ref);
  if (!row) return notFound(c);
  if (c.db.skipped.has(id)) return v2Error(409, 'invalid_state', 'Task is already skipped.', { state: 'skipped' });
  const visit = kind === 'visit' ? c.db.visits.get(Number(ref)) : undefined;
  if (visit && visit.state !== 'planned') return v2Error(409, 'invalid_state', `Task cannot be skipped while ${visit.state}.`, { state: visit.state });
  const out = { ...c.sample(), task_id: id, state: 'skipped', skipped_at: String(c.body.device_time ?? c.iso()), applied: true };
  c.db.skipped.set(id, out);
  row.status = 'skipped';
  if (visit) visit.state = 'cancelled';
  syncPlan(c.db);
  return out;
};
const haversine = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 6_371_000 * 2 * Math.asin(Math.sqrt(a));
};
const findVisit = (c: Ctx): MockVisit | undefined => {
  const id = c.params.id;
  return c.db.visits.get(Number(id)) ?? [...c.db.visits.values()].find(v => v.client_key === id);
};
const invalidState = (v: MockVisit) => v2Error(409, 'invalid_state', `Visit is ${v.state}.`, { state: v.state });

const startVisit: Handler = c => {
  const b = c.body;
  const shapes = [b.visit_id !== undefined, b.mechanic_id !== undefined, b.name !== undefined || b.phone_number !== undefined].filter(Boolean).length;
  if (shapes !== 1 || ((b.name !== undefined) !== (b.phone_number !== undefined))) {
    return v2Error(400, 'validation', 'Send exactly one of visit_id, mechanic_id, or name with phone_number.', { fields: { visit_id: ['Send exactly one target.'] } });
  }
  let visit: MockVisit | undefined;
  if (b.visit_id !== undefined) {
    visit = c.db.visits.get(Number(b.visit_id));
    if (!visit) return notFound(c);
    if (visit.state !== 'planned' && visit.state !== 'unable') return invalidState(visit);
  }
  const open = [...c.db.visits.values()].find(v => v.state === 'in_progress');
  if (open) return v2Error(409, 'another_visit_in_progress', 'Finish or cancel the open visit first.', { visit_id: open.visit_id });
  const lat = Number(b.latitude), lng = Number(b.longitude);
  const hasRef = !!visit && visit.latitude !== null && visit.longitude !== null;
  const distance = hasRef ? Math.round(haversine(lat, lng, visit!.latitude!, visit!.longitude!) * 10) / 10 : null;
  const inRange = distance === null ? null : distance <= c.settings.maxDistanceM;
  if (c.settings.checkInMode === 'block' && inRange === false) {
    return v2Error(422, 'out_of_range', 'You are too far from the workshop.', { distance_m: distance, max_distance_m: c.settings.maxDistanceM });
  }
  if (!visit) {
    const known = c.db.plan.visits.find((v: Json) => v.mechanic_id === b.mechanic_id);
    visit = {
      visit_id: nextId(c.db), client_key: null, state: 'planned', planned: false, latitude: null, longitude: null, started_at: null, finished_at: null, photos: 0,
      mechanic: { id: b.mechanic_id ?? null, name: String(b.name ?? known?.name ?? 'Mechanic'), shop_name: String(known?.shop_name ?? b.name ?? 'Workshop') },
    };
    c.db.visits.set(visit.visit_id, visit);
  }
  visit.state = 'in_progress'; visit.client_key = String(b.idempotency_key); visit.started_at = String(b.device_time);
  syncPlan(c.db);
  return {
    ...c.sample(), visit_id: visit.visit_id, client_key: visit.client_key, state: 'in_progress', started_at: visit.started_at, received_at: c.iso(),
    distance_m: distance, max_distance_m: c.settings.maxDistanceM, in_range: inRange, check_in_mode: c.settings.checkInMode,
    reference_location: hasRef ? { latitude: visit.latitude, longitude: visit.longitude, source: 'address' } : null,
    mechanic: visit.mechanic, replayed: false,
  };
};
const markUnable: Handler = c => {
  const v = findVisit(c); if (!v) return notFound(c);
  if (v.state !== 'planned') return invalidState(v);
  v.state = 'unable'; syncPlan(c.db);
  return { ...c.sample(), visit_id: v.visit_id, state: 'unable', reason: c.body.reason, unable_at: String(c.body.device_time ?? c.iso()) };
};
const addPhoto: Handler = c => {
  const v = findVisit(c); if (!v) return notFound(c);
  if (v.state === 'planned') return v2Error(409, 'visit_not_started', 'Start the visit before adding photos.');
  if (v.state === 'cancelled') return invalidState(v);
  v.photos += 1;
  return { ...c.sample(), photo_id: nextId(c.db), client_key: c.body.idempotency_key ?? null, visit_id: v.visit_id, position: v.photos };
};
const attachRecording: Handler = c => {
  const v = findVisit(c); if (!v) return notFound(c);
  if (v.state !== 'in_progress' && v.state !== 'finished') return v.state === 'planned' ? v2Error(409, 'visit_not_started', 'Start the visit first.') : invalidState(v);
  return { ...c.sample(), recording_id: nextId(c.db), visit_id: v.visit_id };
};
const finishVisit: Handler = c => {
  const v = findVisit(c); if (!v) return notFound(c);
  if (v.state !== 'in_progress') return v.state === 'planned' ? v2Error(409, 'visit_not_started', 'Start the visit first.') : invalidState(v);
  const finished = String(c.body.device_time ?? c.iso());
  const duration = Math.max(0, Math.round((Date.parse(finished) - Date.parse(v.started_at ?? finished)) / 1000));
  const short = duration < c.settings.shortVisitSecs;
  if (short && !c.body.short_visit_reason) {
    return v2Error(400, 'validation', 'A reason is needed for a short visit.', { fields: { short_visit_reason: ['Required for a short visit.'] }, duration_secs: duration, min_secs: c.settings.shortVisitSecs });
  }
  v.state = 'finished'; v.finished_at = finished; syncPlan(c.db);
  const steps = Array.isArray(c.body.next_steps) ? c.body.next_steps.map((s: Json) => ({ id: nextId(c.db), text: s.text, due_on: s.due_on ?? null })) : [];
  return {
    ...c.sample(), visit_id: v.visit_id, state: 'finished', started_at: v.started_at, finished_at: finished, duration_secs: duration,
    short_visit: short, outcome: c.body.outcome, next_steps: steps, follow_up_id: c.body.follow_up ? nextId(c.db) : null, replayed: false,
  };
};
const cancelVisit: Handler = c => {
  const v = findVisit(c); if (!v) return notFound(c);
  if (v.state === 'finished' || v.state === 'cancelled') return invalidState(v);
  v.state = 'cancelled'; syncPlan(c.db);
  return { ...c.sample(), visit_id: v.visit_id, state: 'cancelled', cancelled_at: String(c.body.device_time ?? c.iso()) };
};
const visitSummary: Handler = c => {
  const v = findVisit(c); if (!v) return notFound(c);
  return { ...c.sample(), visit_id: v.visit_id };
};

/* ---------- cart and orders ---------- */
const recalcCart = (cart: Json) => {
  let total = 0;
  for (const store of cart.stores) {
    const sub = store.items.reduce((s: number, i: Json) => s + Number(i.product?.price?.unit_price ?? 0) * i.quantity, 0);
    store.sub_total = money(sub); total += sub;
  }
  if (cart.cost_breakup) Object.assign(cart.cost_breakup, { subtotal: money(total), total_discount: '0.00', net_payable: money(total) });
  if ('aov_applicable_price' in cart) cart.aov_applicable_price = money(total);
  return total;
};
const cartView = (c: Ctx) => {
  const sample = c.sample(); const out: Json = {};
  for (const key of Object.keys(sample)) out[key] = key in c.db.cart ? clone(c.db.cart[key]) : sample[key]; // v4 and v5 list different keys
  out.stores = clone(c.db.cart.stores);
  return out;
};
const updateCart: Handler = c => {
  const items = c.body.items;
  if (!Array.isArray(items) || !items.length) return new Reply(400, { items: ['This field is required.'] });
  const store = c.db.cart.stores[0];
  for (const it of items) {
    if (!it || it.product === undefined || it.quantity === undefined || it.operation === undefined) return new Reply(400, { items: ['Each item needs product, quantity and operation.'] });
    const sku = String(it.product); const qty = Number(it.quantity); const opn = String(it.operation).toLowerCase();
    let row = store.items.find((r: Json) => r.sku === sku);
    // The docs do not list the operation values. The mock reads "add" and "remove" as relative and anything else as "set".
    const target = opn === 'add' ? (row?.quantity ?? 0) + qty : opn === 'remove' ? (row?.quantity ?? 0) - qty : qty;
    if (target <= 0) { store.items = store.items.filter((r: Json) => r.sku !== sku); continue; }
    if (!row) { row = { sku, quantity: 0, product: { sku, name: `Product ${sku}`, price: { unit_price: '100.00', mrp: '120.00' } } }; store.items.push(row); }
    row.quantity = target;
  }
  recalcCart(c.db.cart);
  return cartView(c);
};
const clearCart: Handler = c => { c.db.cart.stores[0].items = []; recalcCart(c.db.cart); return cartView(c); };
const createOrder: Handler = c => {
  const items = c.db.cart.stores.flatMap((s: Json) => s.items);
  if (!items.length) return new Reply(400, { detail: 'Cart is empty.', code: 'invalid_request' });
  const total = recalcCart(c.db.cart);
  const n = nextId(c.db);
  const orderId = `SO-MOCK-${n}`;
  const template = fixture('orders.listMine').results[0];
  c.db.orders.unshift({ ...template, id: n, order_id: orderId, status: 'placed', order_date: c.iso(), total_price: money(total), total_items: items.reduce((s: number, i: Json) => s + i.quantity, 0), return_request: null });
  c.db.today.orders_today += 1; c.db.today.gmv_today += total;
  c.db.cart.stores[0].items = []; recalcCart(c.db.cart);
  const out = c.sample();
  return { ...out, parent_order_id: `PO-MOCK-${n}`, store_order_ids: [orderId], ...('net_payable' in out ? { net_payable: total, subtotal: total } : {}) };
};
const listOrders: Handler = c => ({ ...c.sample(), count: c.db.orders.length, results: clone(c.db.orders) });

/* ---------- leave, inbox, settings ---------- */
const createLeave: Handler = c => {
  const start = String(c.body.start); const end = String(c.body.end ?? start);
  const days = Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1);
  const row = { ...c.sample(), id: nextId(c.db), sales_exec_id: c.user?.id, kind: c.body.kind ?? 'LEAVE', start, end, days, reason: c.body.reason ?? '', status: 'PENDING', note: '', created_at: c.now.toISOString(), decided_at: null };
  if (c.body.half !== undefined) row.half = c.body.half;
  c.db.leaves.unshift(row);
  return row;
};
const cancelLeave: Handler = c => {
  const row = c.db.leaves.find((l: Json) => String(l.id) === c.params.id);
  if (!row) return new Reply(400, { detail: 'Leave request not found.' });
  if (row.status === 'CANCELLED') return new Reply(400, { detail: 'Leave request is already cancelled.' });
  row.status = 'CANCELLED';
  return clone(row);
};
const syncInbox = (db: MockDb) => {
  const unread = db.inbox.results.filter((m: Json) => !m.read_at).length;
  db.inbox.unread = unread; db.today.inbox_unread = unread;
  return unread;
};
const markAllRead: Handler = c => {
  let marked = 0;
  for (const m of c.db.inbox.results) if (!m.read_at) { m.read_at = c.now.toISOString(); marked++; }
  return { marked, unread: syncInbox(c.db) };
};
const markRead: Handler = c => {
  const m = c.db.inbox.results.find((x: Json) => String(x.id) === c.params.id);
  const marked = m && !m.read_at ? 1 : 0;
  if (m && !m.read_at) m.read_at = c.now.toISOString();
  return { marked, unread: syncInbox(c.db) };
};
const updateSettings: Handler = c => {
  if (c.body.preferences && typeof c.body.preferences === 'object') Object.assign(c.db.settings.preferences, c.body.preferences);
  c.db.settings.updated_at = c.iso();
  return clone(c.db.settings);
};

/* ---------- simple collections: list, create, update ---------- */
/** Fills a copy of the docs sample row with any matching keys from the request body. */
const fromTemplate = (template: Json, body: Json, extra: Json) => {
  const row = clone(template);
  for (const key of Object.keys(row)) if (body[key] !== undefined) row[key] = body[key];
  return Object.assign(row, extra);
};
const collection = (pick: (c: Ctx) => Json, opId: string, onCreate: (c: Ctx) => Json = () => ({})) => ({
  list: ((c: Ctx) => { const col = pick(c); const out = clone(col); if ('count' in out) out.count = col.results.length; return out; }) as Handler,
  create: ((c: Ctx) => {
    const col = pick(c);
    const row = fromTemplate(fixture(opId), c.body, { id: nextId(c.db), ...onCreate(c) });
    col.results.unshift(row);
    return clone(row);
  }) as Handler,
});
const followups = collection(c => c.db.followups, 'followups.create', () => ({ status: 'open', overdue: false, reschedule_count: 0 }));
const updateFollowup: Handler = c => {
  const row = c.db.followups.results.find((f: Json) => String(f.id) === c.params.id);
  if (!row) return notFound(c);
  if (row.status !== 'open') return v2Error(409, 'invalid_state', `Follow-up is ${row.status}.`, { state: row.status });
  if (c.body.action === 'reschedule') { row.due_on = c.body.due_on ?? row.due_on; row.due_time = c.body.due_time ?? row.due_time; row.reschedule_count = (row.reschedule_count ?? 0) + 1; row.overdue = false; }
  else if (c.body.action === 'done') row.status = 'done';
  else if (c.body.action === 'cancel') row.status = 'cancelled';
  else return v2Error(400, 'validation', 'action must be reschedule, done or cancel.', { fields: { action: ['Invalid action.'] } });
  return clone(row);
};
const disputes = collection(c => c.db.disputes, 'incentives.createDispute', () => ({ status: 'open' }));
const threads = collection(c => c.db.threads, 'messages.createThread', () => ({ status: 'open', unread: 0 }));
const mechanicRequests = collection(c => c.db.mechanicRequests, 'mechanics.createRequest', c => ({ status: 'pending', created_at: c.iso(), updated_at: c.iso(), mechanic_id: null, corrections: [], rejection_reason: '', reviewed_at: null }));
const complaintsOf = (c: Ctx) => {
  const key = c.params.id;
  if (!c.db.complaints.has(key)) { const seed = fixture('orders.listComplaints'); seed.results.forEach((r: Json) => { r.order_id = key; }); c.db.complaints.set(key, seed); }
  return c.db.complaints.get(key);
};
const complaints = collection(complaintsOf, 'orders.createComplaint', c => ({ order_id: c.params.id, status: 'open' }));
const messagesOf = (c: Ctx) => {
  const key = c.params.id;
  if (!c.db.messages.has(key)) c.db.messages.set(key, { ...fixture('messages.listMessages'), thread_id: key });
  return c.db.messages.get(key);
};
const sendMessage: Handler = c => {
  const col = messagesOf(c);
  if (c.body.read_up_to !== undefined && c.body.body === undefined) { col.unread = 0; return clone(col); }
  const row = fromTemplate(fixture('messages.sendMessage'), c.body, { id: nextId(c.db), sender_role: 'se', sender_name: c.user?.name ?? 'SE', sent_at: c.iso(), device_sent_at: c.body.device_sent_at ?? c.iso(), read_at: null, attachments: c.body.attachments ?? [] });
  col.results.push(row);
  return clone(row);
};

export const handlers: Record<string, Handler> = {
  'auth.requestOtp': requestOtp,
  'auth.login': login,
  'auth.requestOtpLegacy': requestOtpLegacy,
  'auth.loginLegacy': loginLegacy,
  'auth.refreshToken': refreshToken,
  'auth.logout': logout,
  'attendance.getStatus': c => ({ status: c.db.attendance.open ? 'checked_in' : 'checked_out' }),
  'attendance.checkIn': checkIn,
  'attendance.checkOut': checkOut,
  'attendance.getClock': clockOf,
  'attendance.setBreak': setBreak,
  'home.getToday': c => clone(c.db.today),
  'plan.get': c => clone(c.db.plan),
  'plan.skipTask': skipTask,
  'visits.start': startVisit,
  'visits.markUnable': markUnable,
  'visits.addPhoto': addPhoto,
  'visits.attachRecording': attachRecording,
  'visits.finish': finishVisit,
  'visits.cancel': cancelVisit,
  'visits.getSummary': visitSummary,
  'cart.get': cartView,
  'cart.update': updateCart,
  'cart.getV5': cartView,
  'cart.updateV5': updateCart,
  'cart.clearV5': clearCart,
  'orders.create': createOrder,
  'orders.createV3': createOrder,
  'orders.listMine': listOrders,
  'leave.list': c => clone(c.db.leaves),
  'leave.create': createLeave,
  'leave.cancel': cancelLeave,
  'inbox.list': c => { syncInbox(c.db); return { ...clone(c.db.inbox), count: c.db.inbox.results.length }; },
  'inbox.markAllRead': markAllRead,
  'inbox.markRead': markRead,
  'settings.get': c => clone(c.db.settings),
  'settings.update': updateSettings,
  'followups.list': followups.list,
  'followups.create': followups.create,
  'followups.update': updateFollowup,
  'incentives.listDisputes': disputes.list,
  'incentives.createDispute': disputes.create,
  'messages.listThreads': threads.list,
  'messages.createThread': threads.create,
  'messages.listMessages': c => clone(messagesOf(c)),
  'messages.sendMessage': sendMessage,
  'mechanics.listRequests': mechanicRequests.list,
  'mechanics.createRequest': c => (c.body.dry_run === true || c.body.dry_run === 'true' ? { duplicate: c.sample().duplicate } : mechanicRequests.create(c)),
  'orders.listComplaints': complaints.list,
  'orders.createComplaint': complaints.create,
  'catalog.getSearchHistory': c => clone(c.db.searchHistory),
  'catalog.clearSearchHistory': c => { c.db.searchHistory.search_history = []; return new Reply(204, null); },
  'media.abortUpload': () => new Reply(204, null),
};
