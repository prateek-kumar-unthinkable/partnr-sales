import { createMockApi } from '../src';
import type { MockOptions } from '../src';

export const USER = { phone_number: '9876543210', poc_id: 'POC-GGN-0217' };

/** A signed-in api on a mock with no latency. */
export async function signedIn(options: MockOptions = {}) {
  const made = createMockApi({ delay: 0, ...options });
  await made.api.auth.requestOtp(USER);
  await made.api.session.signIn({ ...USER, otp: options.otp ?? '1234' });
  return made;
}
export const uuid = (() => { let n = 0; return () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`; })();
