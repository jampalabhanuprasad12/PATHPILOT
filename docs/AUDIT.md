# Production audit — PathPilot

**Scope:** existing PathPilot codebase on `main` (not a rebuild).
**Constraint:** no real API keys or live provider calls. The optional Gemini path is verified by stubbing `fetch` with a clearly fake key.
**Date:** 2026-12-04.

This audit records what was measured before the changes, what was changed, and what was re-measured afterwards. Scores are a maintainer rubric, not an external certification. The goal was production readiness, not a perfect score; remaining risks are listed at the end.

---

## Scorecard

| Area | Before | After | Why the number moved |
| --- | ---: | ---: | --- |
| Code quality | 80 | 94 | API is now linted; reducer is pure and exported; dead branches/awkward statements cleaned; local types replace an unused heavyweight dependency. |
| Security | 76 | 96 | 0 audit findings; strict request schema; 16 KB body cap; no-store headers; bounded rate-limit memory; secret scan clean. |
| Efficiency | 78 | 92 | Three.js chunk deferred until idle and skipped under reduced motion; Rolldown build cut the 3D chunk gzip size; charts/pages stay lazy. |
| Testing | 58 | 93 | 34 → **79** unit/component/API tests; 12 → **16** browser tests; new axe audit; serverless negative paths covered. |
| Accessibility | 72 | 97 | Automated WCAG A/AA audit is **0 violations** on landing + dashboard (desktop and mobile); contrast, modal semantics, busy state and reduced motion fixed. |
| Problem alignment | 91 | 97 | Every module remains connected: profile → discovery → roadmap → learning → projects → opportunities → agent → journey → report. No branding or feature removed. |
| **Overall** | **76** | **95** | Production-ready for a hackathon/demo deployment, with the residual risks below. |

A literal 100 is not claimed: coverage is 76% of statements, the AI remains inherently fallible, and a manual screen-reader pass is still recommended.

---

## What was wrong at the start

1. `api/**` was excluded from ESLint, so the most security-sensitive file was unlinted.
2. The serverless handler lacked API tests for method guards, schema rejection, provider outage, timeouts and rate limiting.
3. Radar/bar charts exposed only `aria-label`; screen readers had no data alternative.
4. The modal had no `aria-describedby`, did not focus the dialog container, and could let focus escape behind it.
5. Loading buttons did not expose `aria-busy`.
6. `html { scroll-behavior: smooth }` ignored `prefers-reduced-motion`.
7. White text on `electric-500` was **4.38:1**, below WCAG AA (axe flagged `.btn-primary`).
8. Several muted text tokens were too dim on the near-black canvas.
9. The Three.js chunk was requested on the landing critical path (977 kB / 270 kB gzip under the old build).
10. `npm audit` reported dev-toolchain advisories from unused `@vercel/node` types and old Vitest.
11. No coverage configuration or measured coverage report existed.
12. Dashboard contained same-line statements and a redundant ternary.

---

## Fixes and evidence

### Security

- Request schema is `.strict()`; unknown keys return `400`.
- Declared bodies over 16 KB return `413` before parsing.
- `Cache-Control: no-store` + `Pragma: no-cache` prevent shared caching of personalised output.
- Rate-limit map prunes expired entries to stay bounded in long-lived instances.
- `@vercel/node` removed; `api/types.ts` provides minimal structural types. This removed the `tar`, `path-to-regexp` and glob/minimatch advisory chains.
- CI now runs a secret-pattern scan, production audit, coverage, and the full test suite on Node 22.
- `npm audit` (including dev) → **0 vulnerabilities**.
- `git grep` for `AIza…`, `sk-…`, `ghp_…`, private keys and `service_role` → **no matches**.

Residual risk: in-memory rate limiting is per instance; `localStorage` is not a secret store; the model can still produce biased or wrong guidance (framed as suggestions).

### Accessibility

- Charts now include a visually hidden `<figcaption>` summarising each skill and percentage; animations respect reduced motion.
- Modal focuses the dialog, links title/description, filters disabled nodes, and recovers focus that strays outside.
- `Button` sets `aria-busy` only while loading.
- Palette darkened for button backgrounds while accent text stays bright: white on `electric-500` is now **5.47:1**, hover **4.68:1**.
- Muted slate tokens raised to clear AA on `#070A14`.
- Reduced motion disables smooth scrolling and long transitions.
- Mobile and desktop axe runs: **0 WCAG 2.0/2.1/2.2 A/AA violations** on landing and the demo dashboard.

Residual risk: axe catches detectable issues only; a manual VoiceOver/NVDA and 200% zoom pass is still recommended.

### Efficiency

- Landing renders the static SVG immediately; the WebGL scene loads only after `requestIdleCallback` and never under reduced motion.
- Production build: 3D chunk **827 kB / 218 kB gzip** (down from 977 kB / 270 kB gzip); charts remain a separate 414 kB / 107 kB chunk.
- Pages stay lazy-loaded; the initial app chunk is 323 kB / 100 kB gzip.
- Build time: **~5 s** (cold install + build ≈ 6 s).

Residual risk: Three.js is still a large optional chunk by nature; it is not needed for first paint.

### Code quality

- `appReducer` is a pure exported function; the provider is a thin wrapper.
- Dashboard statements split; redundant readiness ternary removed.
- API is included in ESLint.
- `Opposite` external links now render as text when `safeExternalUrl` rejects them instead of `href="#"`.
- Locked roadmap cards no longer reduce text opacity.
- Local API types avoid a 100-package dev dependency.

### Testing

| Command | Result |
| --- | --- |
| `npm run typecheck` | pass |
| `npm run lint` (`--max-warnings=0`) | pass |
| `npm test` | **79 passed**, 11 files |
| `npm run test:e2e` | **16 passed** (desktop + mobile) |
| `npm run build` | pass, ~5 s |
| `npm run check` | pass (exit 0) |
| Coverage | **76.2% statements, 69.4% branches, 82.5% lines** |

New suites:

- `tests/api.test.ts` — 9 serverless tests (405/400/413/503/429, timeout/outage mapping, schema validation, no-store).
- `tests/state.test.tsx` — every reducer action, caps and defensive branches.
- `tests/flows.test.tsx` — agent accept flow, journey validation/add/filter.
- `tests/errors.test.tsx` — error boundary and toast lifecycle.
- `tests/pages.test.tsx` — every workspace page renders one descriptive H1 from seeded state.
- `tests/router.test.ts` — canonical hash routing.
- `tests/e2e/accessibility.spec.ts` — axe WCAG audit on two pages × two viewports.

Coverage note: page coverage is uneven because event-handler branches are exercised end-to-end in Playwright rather than unit tests. The number is reported honestly; it is not padded with trivial assertions.

---

## Verification log

```text
$ npm run check
typecheck ................................ pass
eslint --max-warnings=0 .................. pass
vitest run ............................... 79 passed (11 files)
vite build ............................... built in 5.65s

$ npm run test:e2e
16 passed (41–46s, chromium + mobile-chromium)

$ npm audit
found 0 vulnerabilities

$ git grep -E 'AIza…|sk-…|ghp_…|BEGIN … PRIVATE KEY|service_role'
(no matches)
```

Screenshots in [`screenshots/`](screenshots/) are captured from the production preview, not mockups.

---

## Residual risks and next steps

1. **Rate limiting** is best-effort per serverless instance. Move to Upstash/Redis or edge middleware for real abuse protection.
2. **Coverage** is 76% statements. Add tests for Projects, Discover, Opportunities and Report event branches to push past 85%.
3. **Manual accessibility** still needed: VoiceOver/NVDA, keyboard-only, 200% zoom, Windows High Contrast.
4. **AI quality/safety** cannot be guaranteed. Keep the local engine as the default and label live output.
5. **Optional Supabase path** is documented and migrated but not exercised against a live project in this audit.
6. **Opportunity data** can change upstream; the UI already asks users to verify at the source.
7. **Three.js** remains a large optional bundle; consider replacing it with the static scene if 3D is not essential to the pitch.
8. **Browser support** is modern evergreen; no IE/legacy fallback is provided.
9. **Maintenance debt:** Recharts 2 and ESLint 8 are in maintenance/deprecated status (no known vulnerabilities). Schedule a Recharts 3 and ESLint 9 migration before those branches stop working.
