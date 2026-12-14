# Partnr Sales app

## Priority

- Performance and reliability come first.
- Keep behaviour predictable under load and during failures.
- When a tradeoff is required, choose correctness and robustness over short-term convenience.

## Work style

- Make large framework, architecture or styling changes only for a clear, stated reason.
- Use TypeScript aggressively: model the domain in types so wrong code fails to compile.

## Seams

Everything that touches the outside world sits behind a small TypeScript interface in `services/` with a real implementation and a fake for tests: storage, location, camera, push, analytics, crash reporting, feature flags, calling. Features depend on the interface. Swapping a vendor is then a one-folder change.

The network has one seam: `@partnr/api`. Screens read and write server data through hooks in `data/`, which call `@partnr/api`. The real backend later plugs in at the `Transport` in `packages/api` and nowhere else.

`services/` and `data/` live in `src/`. Create either one when it does not exist yet.

`packages/api/src/generated` is produced by `pnpm --filter @partnr/api generate`. Change the generator or its manifest, then regenerate.

## Constants

Name every meaningful number. A value for timing, sizing, limits, scoring or layout behaviour lives as a named constant in a constants or config file and is imported where used. Inline literals are fine only for structural values: `0`, `1`, `-1`, loop increments, array indexes, and simple API values where a name would reduce clarity.

## Guides

- Read `.guides/expo-guide.md` before using an Expo, EAS or React Native API, adding a library, or touching routes or native config.
- Read `.guides/style-guide.md` before writing or reviewing code.
- Read `.guides/test-guide.md` before writing or changing tests.
- Read `.guides/commit-and-pr-guide.md` before writing a commit message or opening a pull request.
