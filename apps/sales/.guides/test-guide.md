# Test guide

Adapted from the testing rules of T3 Code (`pingdotgg/t3code`, `docs/internals/15_testing.md`).

## Proof and the keep bar

Every change needs **proof** that it works, written in the pull request's Verification section: what you ran, on which device, and what you saw. "Tests pass" alone is not proof. For a user-facing change, run the app.

Proof is not the same as a permanent test. Commit a new test only when **both** are true:

1. It catches a realistic regression that TypeScript, lint and the existing tests miss.
2. Normal users would hit that regression, **or** it guards a high-consequence area: sign-in and session, data loss or corruption, the offline queue, money (orders, payments, earnings), or the contract with `@partnr/api`.

Zero new tests is a valid outcome for a narrow fix.

**Leave out** tests for what types already guarantee, trivial logic, smoke renders, tests that only assert a mock was called, callback wiring, and cosmetic UI changes (copy, ordering, spacing, colour).

## Where a test goes

- **Extend before you add.** If a test already covers the area, add a row or an assertion to it.
- Test at **one layer**: the lowest one that fails without the fix.
- Logic a component uses lives in its own module with a unit test beside it, so it is tested without rendering.
- Put the test next to the source as `<name>.test.ts` or `<name>.test.tsx`. Shared test helpers go in `<name>.test-support.ts`.
- Write repeated cases as a table with `test.each`, never as a loop around `test`.

## Fakes, not mocks

- Test against **fakes**: each seam in `services/` has a hand-written fake that implements its interface, records what was called, and lets the test drive events and resolve pending work.
- For server data, use the `@partnr/api` mock server and its controls: delays, offline, forced failures, expired tokens, reset. See `packages/api/README.md`. Set the delay to `0` in tests.
- Leave `jest.mock` and `jest.doMock` out of new tests. When a fake does not exist yet, write it next to its seam.
- In a seam's own tests, import the native module as a type only (`import type`), so its native code never loads.

## Deterministic time

- Drive time with Jest fake timers or an injected clock. A test that needs a sleep, a polling loop or a longer timeout to pass is wrong.
- Assert on events, state and counts, never on `Date.now()` or `performance.now()` differences.
- Leave per-test timeouts and retries out: fix a flaky test, never retry it.
- A skipped test carries its tracking issue and reason on the line above: `// quarantine: #<issue> <why>`.

## Tools

- Jest with the `jest-expo` preset.
- React Native Testing Library for components and hooks: query the way a user finds things (role, label, text), and test hooks with `renderHook`.
