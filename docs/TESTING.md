# Testing and quality gates

## Commands

```bash
npm run typecheck      # strict TypeScript project build, no emit
npm run lint           # ESLint + jsx-a11y, zero warnings allowed
npm test               # Vitest + React Testing Library
npm run test:watch     # local watch mode
npm run test:coverage  # coverage report
npm run build          # typecheck + Vite production build
npm run test:e2e       # Playwright (install browsers first)
npm run check          # typecheck + lint + test + build
```

First-time Playwright setup:

```bash
npx playwright install chromium
```

The Playwright config starts the Vite dev server on `127.0.0.1:4173` and runs Chromium desktop plus a Pixel 7 profile.

## Automated coverage

### `tests/engine.test.ts` — deterministic product logic

- Recommendations always include reasons and gaps.
- Scores are bounded and never presented as certainty.
- Profile completeness reflects real fields.
- Roadmaps have unique checklist IDs, objectives, resources and ordered stages.
- Less available time never shortens the estimated roadmap.
- Stage unlocking follows completion; earlier stages can be reopened.
- Readiness increases only after recorded work.
- Skill gaps contain only skills below the demonstrated level.
- Opportunity demo records are labelled; live directories use https; no invented deadlines.
- Opportunity matches always carry the “not a selection probability” caution.
- Weekly plans have seven days and respect available hours.
- Next-best-action changes correctly across onboarding/goal/roadmap states.
- The local agent answers the question with actionable suggestions and does not invent dates.

### `tests/ai.test.ts` — live AI boundary

- Accepts the documented server response and assigns safe action ids/status.
- Labels the on-device fallback when the endpoint is unavailable or unconfigured.
- Never calls the network when live mode is off.

### `tests/storage-security.test.ts`

- Valid state round-trips through `localStorage`.
- Corrupt JSON and schema-invalid state safely reset.
- Nested tampering (for example a malformed roadmap checklist item) resets instead of hydrating partial state.
- Reset clears storage.
- Only `http(s)` external URLs pass.
- Control characters are stripped and text is capped.

### `tests/ui.test.tsx` — accessible primitives

- Progress bars expose role, label and min/now/max.
- Loading buttons are disabled and marked `aria-busy`; idle buttons are not.
- Badges communicate status with text, not colour alone.
- Dialogs expose `aria-labelledby` + `aria-describedby`, close on Escape, trap focus (including focus that strays behind the dialog) and unmount.
- Empty states provide a clear action.

### `tests/state.test.tsx` — reducer behaviour

- Every action type: profile, career selection, roadmap replacement, checklist/stage toggles, projects, applications, messages, timeline caps, weekly plans and reset.
- Timeline events are only created for genuine progress (for example, reopening a stage adds nothing).
- Defensive handling of a missing roadmap and unknown actions.

### `tests/flows.test.tsx` — real page interactions

- The agent answers with the labelled local engine, exposes suggestions and accepts one into state.
- The journey dialog validates a short title, then adds the achievement and announces it.
- Timeline filters update their pressed state and keep the honest-record guardrail visible.

### `tests/errors.test.tsx` — resilience

- A render exception is contained, no error detail leaks, and a reload action is offered.
- Toasts are announced, auto-dismiss after four seconds and can be dismissed immediately.

### `tests/api.test.ts` — serverless boundary

- Method guard (`405` + `Allow`), strict body schema (`400`), oversized body (`413`), missing key (`503`).
- Provider request is server-side, validated, uncached (`no-store`) and never called for invalid input.
- Provider outage and malformed output map to generic `502`; twelve requests per minute are allowed before `429`.

### `tests/pages.test.tsx` and `tests/router.test.ts`

- Every workspace page renders a single descriptive H1 from real seeded state.
- Hash routes normalise to canonical `#/…` destinations and ignore query strings.

### `tests/app.test.tsx` — real user workflows

- Landing communicates the problem and both CTAs.
- The landing CTA opens onboarding and updates the hash route.
- Onboarding validates required fields, saves a real profile and navigates to discovery.
- The seeded demo dashboard shows derived state.
- Opportunity demo records are labelled and “Why this matches” opens an accessible dialog with the caution.
- Completing a roadmap stage updates persisted progress.

### `tests/e2e/journey.spec.ts` — browser flows

- Landing headline and CTAs.
- Arjun demo journey: dashboard → roadmap milestone → dashboard updates.
- Onboarding error → valid submission → career discovery.
- Opportunity hub labels demo data and supports Escape-to-close.
- Reduced-motion context renders the SVG fallback and mounts no `<canvas>`.
- Mobile “Open workspace → Open menu” navigation exposes the links and closes with Escape.

### `tests/e2e/accessibility.spec.ts` — automated WCAG audit

- Injects the locally installed `axe-core` build into the live app.
- Runs the WCAG 2.0/2.1/2.2 A+AA rule set on the landing page and demo dashboard, on desktop and mobile Chromium.
- Fails the build on any detected violation; current result is **0 violations**.

> The unit suite is intentionally network-free. Live AI is not required for any test; the fallback path is what the demo uses.

## Measured results (last run)

| Gate | Result |
| --- | --- |
| Unit/component/API tests | **79 passed**, 11 files |
| Playwright flows + axe | **16 passed** (desktop + mobile) |
| Statement coverage | **76.2%** (branch 69.4%, lines 82.5%) |
| TypeScript | strict project build passes |
| ESLint + jsx-a11y | 0 errors, 0 warnings |
| `npm audit` | **0 vulnerabilities** |
| Secret scan | no key patterns found |

Coverage is concentrated on domain logic, state transitions, security boundaries and user-visible flows. Presentational branches inside individual pages remain the main uncovered area; browser flows exercise those paths end-to-end.

## Manual accessibility checklist (WCAG 2.2 AA intent)

Run with keyboard only, then with VoiceOver/NVDA, then at 200% zoom.

- [ ] Skip link becomes visible and moves focus to main content.
- [ ] Every interactive control is reachable in a logical order with a visible focus ring.
- [ ] No keyboard trap; Escape closes dialogs and the mobile menu.
- [ ] Focus returns to the trigger after a dialog closes.
- [ ] Form labels are announced; validation errors use `role="alert"` and identify the problem.
- [ ] `aria-current="page"` marks the active route.
- [ ] Charts have accessible names and text summaries nearby.
- [ ] Status toasts are announced without interrupting the user.
- [ ] Text contrast meets AA at default and 200% zoom; no meaning relies on colour alone.
- [ ] Layout reflows at 320 px width without horizontal scrolling.
- [ ] Reduced motion removes the 3D scene, reveal animations and smooth scrolling.
- [ ] Touch targets are at least ~44 px where practical.

## Manual security checklist

- [ ] No `GEMINI_API_KEY` or other secret in `dist/`, source, or Vite-inlined variables.
- [ ] `api/mentor.ts` returns `503` without a key and `429` when spammed.
- [ ] Invalid/oversized bodies return `400`, not a stack trace.
- [ ] A `javascript:` or `data:` URL is rejected by portfolio/external-link flows.
- [ ] Tampered `localStorage` falls back cleanly.
- [ ] CSP/security headers present on the deployed origin.
- [ ] Supabase RLS tested with two accounts if the cloud path is enabled.

## Definition of done for a change

1. Types are strict; no `any` escaped lint.
2. New logic has a focused unit test; new user flow has a component or e2e test.
3. Keyboard and reduced-motion behaviour considered.
4. No fabricated data, statistics, testimonials or deadlines.
5. `npm run check` passes.
6. Relevant docs and `.env.example` updated.
