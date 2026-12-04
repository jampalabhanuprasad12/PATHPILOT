# PathPilot — Your Personal AI Career Companion

PathPilot is a career operating system for students who are done guessing. It helps learners after Class 10, in Intermediate/Class 12, and in college move from “what should I do?” to a roadmap they can act on today.

The app is a **real, working product**: onboarding, career discovery, an adaptive roadmap, a learning plan, project briefs, an opportunity hub, a career agent, a journey timeline, a weekly report, and a dashboard that updates from actual completed work.

> **Honesty is a product feature.** PathPilot does not invent statistics, testimonials, deadlines, eligibility rules, certifications, or “AI predictions”. Every sample record is labelled. Fit scores are explained as profile overlap, not a chance of selection. Students keep the decision.

---

## Screens

| Landing | Dashboard |
| --- | --- |
| <img src="docs/screenshots/landing-hero.png" alt="PathPilot landing page: Your Future Doesn't Need Guesswork" width="640" /> | <img src="docs/screenshots/dashboard.png" alt="PathPilot demo dashboard for Arjun with readiness, streak and next action" width="640" /> |

| Adaptive roadmap | Mobile |
| --- | --- |
| <img src="docs/screenshots/roadmap.png" alt="Python Developer roadmap with staged milestones and progress" width="640" /> | <img src="docs/screenshots/landing-mobile.png" alt="PathPilot landing page on a phone" width="240" /> |

---

## Demo in 60 seconds

1. `npm install && npm run dev`
2. Open the local URL and choose **Run Arjun's demo journey**.
3. You land on a clearly labelled demo dashboard for Arjun (first-year B.Tech CSE, Python fundamentals, 2 hours/day).
4. Open **My Roadmap → Mark stage complete** and watch readiness, the dashboard, the timeline and the report change from real recorded progress.
5. Open **Career Agent** and ask “What should I learn next?”. Local mode works with no key. Toggle **Live Gemini** only when the server key is configured.

A longer demo script is in [`docs/DEMO.md`](docs/DEMO.md).

---

## What is included

| Module | What it actually does |
| --- | --- |
| Landing | Explains the problem, the workflow, the six modules, and the honest-data boundary. Loads a demo profile on demand. |
| Onboarding | Five skippable steps for stage, interests, existing skills, career areas, learning style and daily study time. Validates and persists with Zod. |
| Career discovery | Ranks 9 career directions from profile overlap, explains every match, shows skill gaps, possible alternatives and a light 3-question check-in that only adjusts emphasis. |
| Adaptive roadmap | Generates staged objectives, curated resources, assignments, project ideas and checklists sized to available study time. Locked/active/done stages, stage completion and progress that feeds the rest of the app. |
| Learning companion | Skill-gap chart, curated free resources, generated practice prompts, and a seven-day plan with intentional rest days and completion tracking. |
| Project builder | 8 real-world briefs with problem statements, objectives, features, milestones, publishing guidance and a validated portfolio/repository link. |
| Opportunity hub | 8 real public directories plus 3 explicitly labelled demo records. Transparent match reasons and cautions, search/filter, saving and application tracking. No invented deadlines. |
| Career agent | Context-aware chat over the student’s profile, goal, roadmap and progress. Accept, reject or modify suggestions. Local engine by default; opt-in live Gemini through a serverless proxy. |
| Journey timeline | Real events from onboarding, goals, milestones, projects, applications and plans, plus manually recorded achievements. Filterable and honest. |
| Weekly report | Readiness, checklist progress, plan completion, portfolio, milestones, gaps and next action, generated only from recorded data and downloadable. |
| Dashboard | Readiness, streak, roadmap progress, applications, next best action, skill radar, today’s actions, matched directories, projects, weekly summary and verified-date handling. |

Supporting assets: dark-first premium UI, glass panels, responsive navigation, reduced-motion fallbacks, accessible dialogs/progress bars/forms, a lazy-loaded 3D landing scene, CI, unit/component tests, Playwright flows, security headers, and a production Postgres schema with RLS.

### Catalogue sizes

- 9 career directions
- 25 skills
- 23 hand-curated free resources
- 8 project briefs
- 11 opportunity records: **8 verified public directories + 3 DEMO records**

---

## Stack

**Client:** React 18, TypeScript (strict), Vite, Tailwind CSS, Framer Motion, React Three Fiber / Three.js, Recharts, Lucide.
**State:** reducer + typed domain model, Zod-validated `localStorage` persistence.
**AI:** deterministic on-device engine by default; optional Gemini 2.0 Flash via `api/mentor.ts`.
**Backend (optional):** Vercel serverless function; Supabase/Postgres schema, Auth and RLS migrations in [`supabase/`](supabase/).
**Quality:** Vitest + React Testing Library, Playwright, ESLint with jsx-a11y, strict TypeScript, GitHub Actions.

---

## Quick start

Requirements: Node.js 22.12+ and npm.

```bash
npm install
npm run dev
```

Open the printed local URL. No account, database or API key is required.

```bash
npm run build      # typecheck + production build
npm run preview    # serve the production build
npm run typecheck
npm run lint
npm test
npm run test:e2e   # install browsers first: npx playwright install chromium
npm run check      # typecheck + lint + unit tests + build
```

> On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm.ps1`.

### Environment variables

Copy `.env.example` to `.env` only if you need optional services. Never commit `.env`.

| Variable | Where | Required | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Server / Vercel env | No | Enables live Gemini responses in `api/mentor.ts`. Never expose it to the client. |
| `VITE_AI_ENDPOINT` | Client build env | No | Overrides the default `/api/mentor` endpoint. |
| `VITE_SUPABASE_URL` | Client build env | No | Only for a Supabase-enabled deployment; the shipped app is local-first. |
| `VITE_SUPABASE_ANON_KEY` | Client build env | No | Supabase anon key only; never a service-role key. |

**Without `GEMINI_API_KEY`** the app is fully functional and labels output as the local engine. It never pretends local output is live AI.

---

## Architecture at a glance

```text
React SPA (Vite)
├── pages/            landing, onboarding, dashboard, discover, roadmap, learn,
│                     projects, opportunities, agent, journey, report
├── context/          reducer-backed app state, toasts
├── lib/              deterministic engine, storage schema, AI client,
│                     hash router, input/link safety
├── data/             careers, skills, resources, projects, opportunities
├── components/       design system, shell, error boundary, 3D scene + fallback
└── types.ts          single domain model used by every module

api/mentor.ts         serverless Gemini proxy (optional, server-side key only)
supabase/             Postgres schema, RLS policies, optional cloud-sync path
```

The engine is pure and testable: recommendations, roadmap generation, stage unlocking, readiness, skill gaps, opportunity matches, weekly plans, next-best-action, project ranking and agent replies all derive from the same state. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### Privacy model

The shipped app stores everything in the browser (`localStorage`, versioned and Zod-validated). There is no hidden analytics, tracking pixel, or third-party account requirement. The demo profile lives only on the student’s device. Live AI is opt-in and sends only the trimmed context defined in [`docs/API.md`](docs/API.md).

The Supabase schema is included for teams that want authenticated, multi-device persistence. It is intentionally **not required** for the demo and is documented as an extension path in [`supabase/README.md`](supabase/README.md).

---

## Accessibility

- WCAG 2.2 AA intent: semantic landmarks, skip links, labelled controls, visible focus, text alternatives, status announcements and no colour-only meaning.
- Modal focus management, Escape close, focus restore and background scroll lock.
- `prefers-reduced-motion` disables the animated scene (static SVG fallback), page reveal motion and chart/transition animation intent.
- Keyboard-operable navigation, filters, forms, dialogs and mobile menu.
- Charts are labelled as images with text summaries nearby.

Manual checks and automated coverage are listed in [`docs/TESTING.md`](docs/TESTING.md).

---

## Security

- No API key is ever bundled. Gemini calls run server-side with a 15-second timeout and a validated JSON response schema.
- Request bodies are Zod-validated; the prompt treats user text as untrusted data.
- Best-effort in-memory rate limiting per IP on the serverless endpoint.
- Strict CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY`, HSTS, Referrer-Policy and Permissions-Policy in `vercel.json`.
- Request bodies are capped at 16 KB; responses are `no-store`. `npm audit` reports **0 vulnerabilities**.
- External links are accepted only after an `http(s)` check; unsafe schemes are rejected.
- Text inputs are length-capped and control characters are stripped before use.
- Local state is schema-validated on read; corrupt or tampered data falls back to a clean state.
- React escapes rendered text by default; the app does not use `dangerouslySetInnerHTML`.

Threat model and production hardening notes: [`docs/SECURITY.md`](docs/SECURITY.md).

---

## Deployment (Vercel)

1. Push the repository to GitHub.
2. Import it in Vercel. Framework preset: **Vite**. Build: `npm run build`. Output: `dist`.
3. Optional: add `GEMINI_API_KEY` as a **server** environment variable (not `VITE_`).
4. Deploy. The serverless function is served at `/api/mentor`; SPA routes fall back to `index.html`.
5. Run the smoke checklist in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

Supabase is optional. To enable the cloud path, create a project, run the migration in [`supabase/migrations/`](supabase/migrations/), configure Auth, and follow [`supabase/README.md`](supabase/README.md).

---

## Testing

```bash
npm test             # 79 unit/component/API tests
npm run test:coverage
npm run test:e2e     # 16 Playwright tests: demo journey, onboarding, opportunity dialog,
                     # reduced-motion fallback, mobile navigation, axe WCAG audit
```

Current measured coverage: **76.2% statements / 82.5% lines**. The suite covers recommendation explanations, stage unlocking, readiness changes, weekly plans, opportunity labelling, prompt-injection-safe agent replies, corrupt storage, unsafe URLs, reducer transitions, accessible dialogs/progress, onboarding persistence, demo dashboard, milestone updates, the serverless 405/400/413/503/429 paths, and an automated WCAG A/AA audit on landing + dashboard.

---

## Known limits (stated on purpose)

- Opportunity records link to real public directories; individual deadlines and eligibility change constantly and must be checked at the source. PathPilot does not scrape or fabricate them.
- Fit scores are transparent profile-overlap heuristics, not psychometric tests or predictions.
- The shipped client is single-device and local-first. Multi-device sync requires the documented Supabase setup.
- Live AI requires a server key and a deployment that supports serverless functions; local mode is always available.
- The 3D landing scene is decorative and has a static fallback; it is not required for any task.

---

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — modules, data flow, engine, persistence, extension points
- [`docs/API.md`](docs/API.md) — `/api/mentor` contract, errors, rate limits
- [`docs/SECURITY.md`](docs/SECURITY.md) — threat model and controls
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Vercel + Supabase rollout and smoke tests
- [`docs/TESTING.md`](docs/TESTING.md) — automated and manual quality gates
- [`docs/DEMO.md`](docs/DEMO.md) - judge/demo script
- [`docs/AUDIT.md`](docs/AUDIT.md) - production audit: scores, evidence, residual risks
- [`supabase/README.md`](supabase/README.md) — schema, Auth, RLS and cloud-sync path
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — contribution workflow

---

## License

MIT. See [`LICENSE`](LICENSE).
