# Partnr Sales app

These rules add to the repository's root `AGENTS.md`.

## Priority

- Performance and reliability come first.
- Keep behaviour predictable under load and during failures.
- When a tradeoff is required, choose correctness and robustness over short-term convenience.

## Work style

- Make large framework, architecture or styling changes only for a clear, stated reason.
- Use TypeScript aggressively: model the domain in types so wrong code fails to compile.

## Constants

Name every meaningful number. A value for timing, sizing, limits, scoring or layout behaviour lives as a named constant in a constants or config file and is imported where used. Inline literals are fine only for structural values: `0`, `1`, `-1`, loop increments, array indexes, and simple API values where a name would reduce clarity.

## Guides

- Read `.guides/expo-guide.md` before using an Expo, EAS or React Native API, adding a library, or touching routes or native config.
- Read `.guides/style-guide.md` before writing or reviewing code.
- Read `.guides/test-guide.md` before writing or changing tests.
