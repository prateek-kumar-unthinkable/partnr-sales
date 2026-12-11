# @partnr/api

Typed API layer for the Partnr Sales Executive app, with an in-process mock of the whole backend.
No backend is needed to build screens against it.

- 101 APIs from the Sales app API docs, exposed as 127 typed functions (some APIs have several methods or sub-routes).
- A mock server that answers all of them, with fake delays, forced failures and an offline switch.
- No runtime dependencies. It uses only `fetch`, `FormData`, `AbortController` and `setTimeout`.

## Use

```ts
import { createApi, createMockTransport, createMemoryTokenStore } from '@partnr/api';

const mock = createMockTransport();                    // 300 to 1,200 ms delay per call by default
const api = createApi({ transport: mock, tokens: createMemoryTokenStore() });

await api.auth.requestOtp({ phone_number: '9876543210', poc_id: 'POC-GGN-0217' });
await api.session.signIn({ phone_number: '9876543210', poc_id: 'POC-GGN-0217', otp: '1234' });

await api.attendance.checkIn({ start_latitude: 28.4595, start_longitude: 77.0266 });
const plan = await api.plan.get();
```

Screens call `api.<group>.<function>()` and never touch the network directly.
In the app, replace `createMemoryTokenStore()` with a store backed by secure storage.

### Moving to the real backend

Only the transport changes:

```ts
import { createHttpTransport } from '@partnr/api';
const api = createApi({ transport: createHttpTransport({ baseUrl: 'https://…' }), tokens });
```

To move one endpoint at a time, write a transport that sends some paths to the HTTP transport and the rest to the mock.

## Mock controls

```ts
mock.controls.setDelay([300, 1200]);                   // or a fixed number; 0 in tests
mock.controls.setDelayFor('plan.get', 5000);           // one slow endpoint
mock.controls.setOffline(true);                        // every call rejects with NetworkError('offline')
mock.controls.setErrorRate(0.1);                       // 10% of calls return 500
mock.controls.failNext('orders.create', 400);          // next matching call fails; also 'timeout', 'offline', or { status, body }
mock.controls.failNext(/^GET \/salesapp\/me\//, 'timeout', 2);
mock.controls.expireAccessTokens();                    // forces the 401-then-refresh path
mock.controls.configure({ checkInMode: 'block' });     // also otp, maxDistanceM, shortVisitSecs, requireAuth, validate
mock.controls.reset();                                 // back to seed data
mock.controls.calls;                                   // every request received
mock.controls.db;                                      // the in-memory state
```

Options to `createMockTransport`: `delay`, `errorRate`, `seed`, `now`, `otp`, `requireAuth`, `validate`, `checkInMode`, `maxDistanceM`, `shortVisitSecs`, `users`.

## What the mock does

Every operation checks the access token, checks the fields the docs mark as required, and matches the path exactly (a wrong trailing slash is a 404, as on the real server). Writes that carry an idempotency key return the first result when repeated.

These flows keep state, so a whole day can be played through:

| Flow | Behaviour |
|---|---|
| Sign-in | Phone and POC ID must match a user. OTP is `1234`. Five wrong OTPs lock the account. Refresh tokens work once. Logout blacklists the refresh token. |
| Attendance | Check-in, check-out, status, the nine-hour clock and breaks agree with each other. A second check-in is refused. |
| Plan and visits | Five visits (one already done) and one call. The visit state machine from the docs: start, unable, photos, recording, finish, cancel. Distance check with `off`, `warn` and `block` modes. Short visits need a reason. |
| Cart and orders | Cart items add up. Placing an order empties the cart and adds the order to the list and to today's figures. |
| Lists with writes | Leave, inbox, follow-ups, disputes, threads and messages, mechanic requests, order complaints and settings reflect what was written. |

All other operations return the sample response from the docs unchanged.

## Client behaviour

- Sends `Authorization: Bearer …` and `source: SalesApp` on every call.
- On a 401 it refreshes the tokens once, shared by all calls in flight, then retries. If the refresh is rejected it clears the tokens and calls `onSessionExpired`.
- Throws `ApiError` (`status`, `code`, `message`, `fields`, `body`) for any non-2xx response, covering both the old and new error formats.
- Throws `NetworkError` (`offline`, `timeout`, `aborted`) when no response arrived.

## Assumptions to confirm

The docs do not settle these, so the mock picks a value. Each is marked in the code.

- Types are inferred from one sample response per API. A field that is `null` in the sample is typed `unknown`, and input types accept extra keys.
- The 36 new APIs are proposed designs in the docs and may change.
- Cart `operation` values are not listed in the docs. The mock reads `add` and `remove` as relative and anything else as "set quantity".
- Clock statuses `not_started` and `done`, plan status `pending`, and the `Not Checked In` and "Cart is empty" error bodies are guesses.
- `returns.list`, `returns.get` and `mechanics.listRequests` wrap or reuse the single sample object, because the docs show one object for several routes.
- Battery replacement has 13 routes in the docs but one sample; the mock answers any sub-path with that sample.
- Admin-only routes under home-sales and return reasons are not exposed as functions.

## Layout

```
scripts/api-docs.json   request, response and error data taken from the API docs page
scripts/generate.py     writes src/generated from it (npm run generate)
src/core                client, transport, errors, token store
src/generated           catalogue of operations, sample responses, types, endpoint functions
src/mock                mock transport, state and stateful handlers
test                    sign-in, a full working day, coverage of every operation, mock controls
```

`npm test` runs the tests and `npm run typecheck` checks types.
