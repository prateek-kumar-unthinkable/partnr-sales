# Partnr Sales Executive app

React Native app for field sales executives, built with Expo development builds for iOS and Android. This repository holds the mobile client only. No backend exists yet: the app runs against the in-process mock server in `packages/api` until the real one is available.

Before changing anything in `apps/sales`, also read `apps/sales/AGENTS.md`: priorities, seams, constants and coding guides for the app.

## Commits and pull requests

**Commit messages** use Conventional Commits: `type(scope): summary`. The summary says what the user sees, not what the code does.

- `fix(checkout): keep the coupon applied after a page refresh`
- `chore(deps): update the date library to the latest minor version`

**Pull request title:** short, and says why the change matters. It may become the merge commit message, so it follows the commit format above.

**Pull request description:**

1. Open with the problem in plain words, then the solution in brief. Lead with the problem, not a list of code changes.
2. **Verification:** how the change was proved: commands, a scenario, before and after screenshots. When no permanent test was added, write `Tests kept: none` and show the proof.
3. End with the model and tool that made the change.

Before submitting, check the title, description and attachments for secrets and private details.
