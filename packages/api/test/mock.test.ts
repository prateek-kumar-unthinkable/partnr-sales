import { describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError, operations } from '../src';
import { fixtures } from '../src/generated/fixtures';
import { handlers } from '../src/mock/handlers';
import { signedIn } from './helpers';

describe('coverage', () => {
  it('has a sample response for every operation', () => {
    expect(operations.length).toBeGreaterThanOrEqual(101);
    for (const op of operations) expect(fixtures[op.id], op.id).toBeDefined();
    expect(new Set(operations.map(o => o.apiPath)).size).toBe(101);
  });

  it('answers every operation without a handler with its sample and success status', async () => {
    const { mock } = await signedIn({ validate: false });
    const token = [...mock.controls.db.access.keys()][0]!;
    for (const op of operations.filter(o => !handlers[o.id])) {
      const path = op.path.replace(/<\w+>/g, '1');
      const res = await mock.send({ method: op.method, path, headers: { Authorization: `Bearer ${token}` }, body: op.method === 'GET' ? undefined : {}, bodyKind: op.bodyKind });
      expect(res.status, op.id).toBe(op.status);
      if (op.status !== 204) expect(res.body, op.id).toEqual(fixtures[op.id]);
    }
  });

  it('never answers a stateful operation with a server error', async () => {
    const { mock } = await signedIn({ validate: false });
    const token = [...mock.controls.db.access.keys()][0]!;
    for (const op of operations.filter(o => handlers[o.id])) {
      const res = await mock.send({ method: op.method, path: op.path.replace(/<\w+>/g, '1'), headers: { Authorization: `Bearer ${token}` }, body: op.method === 'GET' ? undefined : {}, bodyKind: op.bodyKind });
      expect(res.status, op.id).toBeLessThan(500);
    }
  });

  it('checks required fields and matches paths exactly', async () => {
    const { api, mock } = await signedIn();
    const e = await api.visits.reportIssue({} as never).catch((x: ApiError) => x);
    expect((e as ApiError).status).toBe(400); expect(Object.keys((e as ApiError).fields)).toContain('category');
    const res = await mock.send({ method: 'GET', path: '/salesapp/attendance/status/', headers: {}, bodyKind: 'none' });
    expect(res.status).toBe(404);
  });
});

describe('controls', () => {
  it('applies the fake delay', async () => {
    vi.useFakeTimers();
    try {
      const { api, mock } = await (async () => { const p = signedIn(); await vi.runAllTimersAsync(); return p; })();
      mock.controls.setDelay(800);
      let settled = false;
      const call = api.home.getToday().then(() => { settled = true; });
      await vi.advanceTimersByTimeAsync(799); expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(1); await call; expect(settled).toBe(true);
      mock.controls.setDelayFor('plan.get', 5000);
      settled = false;
      const slow = api.plan.get().then(() => { settled = true; });
      await vi.advanceTimersByTimeAsync(4999); expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(1); await slow; expect(settled).toBe(true);
    } finally { vi.useRealTimers(); }
  });

  it('simulates offline, forced failures and random errors', async () => {
    const { api, mock } = await signedIn();
    mock.controls.setOffline(true);
    await expect(api.home.getToday()).rejects.toBeInstanceOf(NetworkError);
    mock.controls.setOffline(false);

    mock.controls.failNext('orders.create', { status: 400, body: { detail: 'Coupons no longer valid', code: 'invalid_request' } });
    const forced = await api.orders.create().catch((e: ApiError) => e);
    expect((forced as ApiError).code).toBe('invalid_request');
    mock.controls.failNext(/^GET \/salesapp\/me\//, 'timeout', 2);
    await expect(api.home.getToday()).rejects.toMatchObject({ kind: 'timeout' });
    await expect(api.plan.get()).rejects.toMatchObject({ kind: 'timeout' });
    expect((await api.plan.get()).date).toBeTruthy();

    mock.controls.setErrorRate(1);
    await expect(api.home.getToday()).rejects.toMatchObject({ status: 500 });
    mock.controls.setErrorRate(0);
    mock.controls.reset();
    expect(mock.controls.calls).toHaveLength(0);
  });
});
