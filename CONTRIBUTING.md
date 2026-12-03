# Contributing to PathPilot

Thanks for helping students get clearer career direction. Please keep the product honest: no fabricated statistics, testimonials, opportunities, deadlines or certifications.

## Setup

```bash
npm install
npm run dev
```

On Windows PowerShell, use `npm.cmd` if script policy blocks `npm.ps1`.

## Before opening a PR

```bash
npm run check
```

This runs strict typecheck, ESLint (including jsx-a11y), the Vitest/RTL suite and a production build. For browser flows:

```bash
npx playwright install chromium
npm run test:e2e
```

## Standards

- TypeScript strict; avoid `any`, non-null assertions without cause, and silent error swallowing.
- Keep domain logic in `src/lib/engine.ts` pure and tested. UI should derive from `AppState`, not create parallel state.
- Every new suggestion must explain “why”, and any score must state what it measures.
- Never invent opportunity data. If a record is illustrative, mark it `source: 'sample'` and label it as DEMO in the UI.
- External links must pass `safeExternalUrl`; user text must be length-capped and sanitised where appropriate.
- New AI output must be schema-validated on the server and rendered as text.
- Follow the existing dark-first design language, spacing, and accessible primitives in `src/components/ui.tsx`.
- Honour `prefers-reduced-motion`; ensure keyboard operation and visible focus.
- Add or update tests for logic and user flows.
- Update docs and `.env.example` when configuration changes.

## Commits and PRs

- Use clear, imperative commit messages (e.g. `Add weekly report download`).
- Keep PRs focused; describe the user problem, the change, and how you verified it.
- Include screenshots for visual changes when possible.
- Confirm no secrets or real student data are included.

## Reporting issues

For security issues, follow [`docs/SECURITY.md`](docs/SECURITY.md) and do not open a public issue. For product bugs, include steps to reproduce, expected/actual behaviour, browser, and whether the data was demo or local.
