import { describe, expect, it } from 'vitest';
import { ApiError, createMockApi } from '../src';
import { signedIn, USER } from './helpers';

const code = (p: Promise<unknown>) => p.then(() => 'no error', (e: ApiError) => `${e.status}:${e.code}`);

describe('sign-in', () => {
  it('signs in with phone, POC ID and OTP', async () => {
    const { api } = await signedIn();
    expect(await api.session.isSignedIn()).toBe(true);
    expect((await api.attendance.getStatus()).status).toBe('checked_out');
  });

  it('rejects a wrong POC ID without saying which part was wrong', async () => {
    const { api } = createMockApi({ delay: 0 });
    expect(await code(api.auth.requestOtp({ ...USER, poc_id: 'POC-XXX' }))).toBe('400:details_mismatch');
  });

  it('counts wrong OTPs and locks the account after five', async () => {
    const { api } = createMockApi({ delay: 0 });
    await api.auth.requestOtp(USER);
    const first = await api.auth.login({ ...USER, otp: '0000' }).catch((e: ApiError) => e);
    expect((first as ApiError).code).toBe('invalid_otp');
    expect(((first as ApiError).body as { error: { attempts_left: number } }).error.attempts_left).toBe(4);
    for (let i = 0; i < 3; i++) await api.auth.login({ ...USER, otp: '0000' }).catch(() => undefined);
    expect(await code(api.auth.login({ ...USER, otp: '0000' }))).toBe('423:account_locked');
    expect(await code(api.auth.login({ ...USER, otp: '1234' }))).toBe('423:account_locked');
  });

  it('rejects calls without a token', async () => {
    const { api } = createMockApi({ delay: 0 });
    expect(await code(api.home.getToday())).toBe('401:http_401');
  });

  it('refreshes an expired access token once, even for parallel calls', async () => {
    const { api, mock } = await signedIn();
    mock.controls.expireAccessTokens();
    const [today, plan, status] = await Promise.all([api.home.getToday(), api.plan.get(), api.attendance.getStatus()]);
    expect(today.date).toBeTruthy(); expect(plan.visits.length).toBeGreaterThan(1); expect(status.status).toBe('checked_out');
    expect(mock.controls.calls.filter(c => c.id === 'auth.refreshToken')).toHaveLength(1);
  });

  it('ends the session when the refresh token is no longer valid', async () => {
    let expired = 0;
    const { api, mock } = createMockApi({ delay: 0 }, { onSessionExpired: () => { expired++; } });
    await api.auth.requestOtp(USER);
    const tokens = await api.session.signIn({ ...USER, otp: '1234' });
    await api.auth.logout({ refresh: tokens.refresh_token }); // blacklists the refresh token on the server only
    mock.controls.expireAccessTokens();
    expect(await code(api.home.getToday())).toBe('401:token_not_valid');
    expect(expired).toBe(1);
    expect(await api.session.isSignedIn()).toBe(false);
  });

  it('signs out', async () => {
    const { api } = await signedIn();
    await api.session.signOut();
    expect(await api.session.isSignedIn()).toBe(false);
  });
});
