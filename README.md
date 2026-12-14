# Partnr Sales

The mobile app for Partnr's field sales executives: the people who visit mechanics' workshops, take orders and follow up with calls. It covers their working day, from punching in with a selfie and location, through the day's planned visits, orders and calls, to targets and punching out.

The app runs on iOS and Android, is built with Expo and React Native, and is written in TypeScript.

## Status

Early. The project setup and the API layer are in place; the app itself is still the Expo starter screens. Product screens arrive one pull request at a time.

There is no backend yet. The app talks to a mock server that runs inside the app, so every screen can be built and tested without one.

## What's here

| Folder | What it is |
|---|---|
| `apps/sales` | The mobile app. |
| `packages/api` | The typed API client and the mock server. See its [README](packages/api/README.md). |

The repository is a pnpm workspace: the app uses `packages/api` directly from the same checkout.

## Getting started

You need:

- Node.js 22.13 or later
- pnpm 12 (the exact version is pinned in `package.json`)
- Xcode for iOS, or Android Studio for Android

Install everything from the repository root:

```bash
pnpm install
```

Build and run the app on a simulator or emulator, from `apps/sales`:

```bash
pnpm ios       # or: pnpm android
```

The first run builds the native app and takes several minutes. After that, start the dev server with `pnpm start` and reopen the installed app; code changes appear immediately.

The app uses a development build, not Expo Go, so it can include any native library it needs. Add libraries with `pnpm expo install <package>` rather than `pnpm add`, so their versions match the Expo SDK.

## Checks

From the repository root:

```bash
pnpm verify    # typecheck, lint and tests in every package
```

Run it before opening a pull request.

## How the app reaches the server

All server calls go through `@partnr/api`. Screens never call `fetch` themselves.

Underneath, the client sends each request through a single *transport*. Today that transport is the mock server. When the real backend is ready, the app swaps in the HTTP transport in one place, and screens don't change. The two can also be mixed, sending finished endpoints to the real server and the rest to the mock, so the switch can happen one feature at a time.

The mock can also be slow, fail or go offline on demand, which is how the app's loading, error and offline states get tested.

## Contributing

Work happens in small pull requests against `main`.

- Commit messages and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org/), for example `feat(visits): show the distance to the next workshop`. The full format is in the [commit and pull request guide](apps/sales/.guides/commit-and-pr-guide.md).
- The other guides in [`apps/sales/.guides`](apps/sales/.guides) cover Expo, code style and tests.

The `AGENTS.md` and `CLAUDE.md` files hold instructions for AI coding agents. People can skip them.
