# Contributing to Nemo AI

Thanks for your interest in improving **Nemo AI**!

## Development Workflow

1. Fork and clone the repository.
2. Install dependencies:
   ```bash
   npm install
   npm --prefix backend install
   ```
3. Run locally with Expo Go:
   ```bash
   npx expo start
   ```
4. Before submitting a PR, verify:
   - `npx expo-doctor` passes (20/20)
   - `npx expo export --platform android` bundles cleanly
   - No API keys, `.env` files, or `.apk` artifacts are staged
   - Backend syntax checks pass: `node --check backend/server.js`

## Conventions

- Keep financial calculations deterministic and aligned between `src/services/financeService.js` and `backend/services/financeEngine.js`.
- Never place secret API keys in client-side `EXPO_PUBLIC_*` variables.
- Any mutating AI action must return `requiresConfirmation: true` and support clean `Undo`.
