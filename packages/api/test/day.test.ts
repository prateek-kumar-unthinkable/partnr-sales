import { describe, expect, it } from 'vitest';
import type { ApiError } from '../src';
import { signedIn, uuid } from './helpers';

const err = (p: Promise<unknown>) => p.then(() => { throw new Error('expected an error'); }, (e: ApiError) => e);
const T0 = '2026-12-11T10:00:00+05:30';
const T1 = '2026-12-11T10:20:00+05:30';

describe('a working day', () => {
  it('runs punch in, visit, order, punch out', async () => {
    const { api } = await signedIn();
    await api.attendance.checkIn({ start_latitude: 28.4595, start_longitude: 77.0266 });
    expect((await api.attendance.getStatus()).status).toBe('checked_in');
    expect((await err(api.attendance.checkIn({ start_latitude: 1, start_longitude: 1 }))).message).toBe('Already Checked In.');
    expect((await api.home.getToday()).punch_in_at).toBeTruthy();

    const plan = await api.plan.get();
    const next = plan.visits.find(v => v.status === 'pending')!;
    const key = uuid();
    const started = await api.visits.start({ idempotency_key: key, device_time: T0, visit_id: next.visit_id, latitude: next.latitude, longitude: next.longitude });
    expect(started.state).toBe('in_progress'); expect(started.in_range).toBe(true); expect(started.replayed).toBe(false);
    const again = await api.visits.start({ idempotency_key: key, device_time: T0, visit_id: next.visit_id, latitude: next.latitude, longitude: next.longitude });
    expect(again.visit_id).toBe(started.visit_id); expect(again.replayed).toBe(true);

    const other = plan.visits.filter(v => v.status === 'pending')[1]!;
    expect((await err(api.visits.start({ idempotency_key: uuid(), device_time: T0, visit_id: other.visit_id, latitude: 0, longitude: 0 }))).code).toBe('another_visit_in_progress');

    await api.visits.addPhoto(started.visit_id, { idempotency_key: uuid(), device_time: T0, photo: { uri: 'file:///p.jpg', name: 'p.jpg', type: 'image/jpeg' } });
    await api.cart.update({ items: [{ product: 'OIL-2001', quantity: 2, operation: 'add' }] });
    const order = await api.orders.create();
    expect(order.store_order_ids).toHaveLength(1);
    expect((await api.orders.listMine()).results[0]!.order_id).toBe(order.store_order_ids[0]);
    expect((await api.cart.get()).stores[0]!.items).toHaveLength(0);

    const done = await api.visits.finish(key, { device_time: T1, outcome: 'order_placed' }, { idempotencyKey: uuid() }); // by client key, as an offline queue would
    expect(done.state).toBe('finished'); expect(done.duration_secs).toBe(1200);
    expect((await err(api.visits.finish(started.visit_id, { device_time: T1, outcome: 'order_placed' }, { idempotencyKey: uuid() }))).code).toBe('invalid_state');
    const after = await api.plan.get();
    expect(after.done).toBe(plan.done + 1);

    await api.attendance.checkOut({ end_latitude: 28.46, end_longitude: 77.03 });
    expect((await api.attendance.getStatus()).status).toBe('checked_out');
  });

  it('asks for a reason on a short visit', async () => {
    const { api } = await signedIn();
    const visit = (await api.plan.get()).visits.find(v => v.status === 'pending')!;
    const key = uuid();
    await api.visits.start({ idempotency_key: key, device_time: T0, visit_id: visit.visit_id, latitude: visit.latitude, longitude: visit.longitude });
    const e = await err(api.visits.finish(key, { device_time: '2026-12-11T10:01:00+05:30', outcome: 'not_interested' }, { idempotencyKey: uuid() }));
    expect(e.status).toBe(400); expect(e.fields.short_visit_reason).toBeTruthy();
    const ok = await api.visits.finish(key, { device_time: '2026-12-11T10:01:00+05:30', outcome: 'not_interested', short_visit_reason: 'owner_left' }, { idempotencyKey: uuid() });
    expect(ok.short_visit).toBe(true);
  });

  it('blocks a far-away check-in when the mode is block', async () => {
    const { api, mock } = await signedIn({ checkInMode: 'block' });
    const visit = (await api.plan.get()).visits.find(v => v.status === 'pending')!;
    const far = await err(api.visits.start({ idempotency_key: uuid(), device_time: T0, visit_id: visit.visit_id, latitude: visit.latitude + 0.01, longitude: visit.longitude }));
    expect(far.status).toBe(422); expect(far.code).toBe('out_of_range');
    mock.controls.configure({ checkInMode: 'warn' });
    const warned = await api.visits.start({ idempotency_key: uuid(), device_time: T0, visit_id: visit.visit_id, latitude: visit.latitude + 0.01, longitude: visit.longitude });
    expect(warned.in_range).toBe(false);
  });

  it('keeps leave, inbox, follow-ups and settings in step with writes', async () => {
    const { api } = await signedIn();
    const leave = await api.leave.create({ start: '2026-12-20', end: '2026-12-21', reason: 'Family function' });
    expect(leave.days).toBe(2);
    expect((await api.leave.list())[0]!.id).toBe(leave.id);
    expect((await api.leave.cancel(leave.id)).status).toBe('CANCELLED');

    expect((await api.inbox.markAllRead()).unread).toBe(0);
    expect((await api.home.getToday()).inbox_unread).toBe(0);

    const created = await api.followups.create({ client_id: uuid(), kind: 'call_back', due_on: '2026-12-12', note: 'Call about brake pads' });
    expect((await api.followups.list()).results[0]!.id).toBe(created.id);
    expect((await api.followups.update(created.id, { action: 'done', client_id: uuid() })).status).toBe('done');

    const settings = await api.settings.update({ client_key: uuid(), device_ts: T0, preferences: { notify_nudges: false } });
    expect(settings.preferences.notify_nudges).toBe(false);
    expect((await api.settings.get()).preferences.notify_nudges).toBe(false);
  });
});
