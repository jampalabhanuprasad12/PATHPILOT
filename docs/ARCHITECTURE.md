# Architecture

PathPilot is a local-first React single-page application with a purely deterministic guidance engine. The optional AI proxy and optional Supabase schema are additive; neither is needed for the product to work.

## High-level flow

```text
User input (onboarding, checklist, project, application)
        │
        ▼
AppContext reducer ──────────────► localStorage (versioned + Zod validated)
        │
        ├── engine.ts (pure functions)
        │     ├── recommendCareers
        │     ├── generateRoadmap / stageStatus
        │     ├── careerReadiness / skillProgress / skillGaps
        │     ├── matchOpportunities / recommendProjects
        │     ├── generateWeeklyPlan / nextBestAction
        │     └── buildAgentReply
        │
        ├── pages (dashboard, discover, roadmap, learn, projects,
        │          opportunities, agent, journey, report)
        │
        └── ai.ts ──(opt-in)──► /api/mentor ──► Gemini API
                                    │
                                    └── server-side key, validation, timeout
```

Every screen reads the same `AppState`. There are no shadow copies of progress. Completing a checklist item or stage immediately affects readiness, the dashboard, the agent context, the timeline and the weekly report.

## Source layout

```text
src/
  types.ts                 Domain model (careers, profile, roadmap, progress, …)
  data/                    Static, reviewed content
    careers.ts             9 career directions with skills and routes
    skills.ts              25 skill definitions
    resources.ts           23 curated free resources
    projects.ts            8 project briefs
    opportunities.ts       8 verified directories + 3 labelled DEMO records
  lib/
    engine.ts              All scoring, planning and agent reasoning
    storage.ts             Versioned localStorage + Zod schema
    security.ts            URL validation and text sanitisation
    ai.ts                  Optional live AI client with labelled fallback
    router.ts              Hash routing (deployment-safe without server rewrites)
  context/
    AppContext.tsx         Reducer, persistence, reset
    ToastContext.tsx       Accessible status announcements
  components/
    ui.tsx                 Card, Badge, Button, ProgressBar, Modal, Toast, Reveal
    AppShell.tsx           Desktop/mobile workspace shell
    ErrorBoundary.tsx      Route-level failure containment
    three/                 Lazy 3D scene + static reduced-motion fallback
  pages/                   One module per product capability
api/mentor.ts              Vercel serverless Gemini proxy
supabase/                  Postgres schema, RLS, Auth profile trigger
tests/                     Vitest + RTL + Playwright
```

## State model

`AppState` is deliberately explicit:

- `profile` — stage, interests, skills, learning style, time, goal, onboarding/demo flags
- `roadmap` — generated stages for the selected career
- `progress` — completed stage and checklist IDs
- `projects` — portfolio entries and status
- `applications` — opportunity tracker
- `messages` — agent conversation (bounded)
- `timeline` — real events (bounded)
- `weeklyPlans` — recent plans
- `selectedCareerIds`, `rejectedActionIds` — agent/recommendation context

`storage.ts` validates the serialised value with Zod. A version mismatch, missing fields, corrupt JSON or tampered shape returns `initialState` rather than crashing. Writes are debounced by React’s effect lifecycle; state is capped where unbounded growth would be a risk (messages, timeline, plans).

## Recommendation engine

All algorithms are pure and deterministic, which makes them testable and makes demo behaviour reproducible.

1. **Career fit** — weighted overlap between interests, activities, skills, stage, stream and explicit career interests. Returns `reasons` and `gaps` with every score. Scores are clamped and labelled as profile overlap, never a prediction.
2. **Roadmap** — a stable sequence of stages derived from the career’s required skills. Stage duration is a function of the skill set and the student’s daily hours. Each stage has an objective, resources, assignments, a project idea and a checklist.
3. **Stage status** — `locked` until the previous stage is nearly complete, then `active`, then `done`. Prevents skipping ahead while keeping earlier stages reopenable.
4. **Readiness** — combines demonstrated skills, completed stages and completed checklist items. It cannot increase without recorded work.
5. **Opportunity match** — compares stage, skill tags and interests; always attaches a caution that the score is not a selection probability and that the source page controls dates/eligibility.
6. **Weekly plan** — seven days, five study days plus rest days, sized to available hours, drawing on active-stage tasks.
7. **Next best action** — a small state machine: profile → onboarding → goal → roadmap → next checklist item → project → opportunity → report.
8. **Agent reply** — intent detection over the question (next step, skills, projects, opportunities, plans, doubts), answered from the student’s real context. Suggestions carry accept/reject/modify status.

## AI boundary

The live path is opt-in in the Career Agent UI. `askAgent` sends a minimal context object to `api/mentor.ts`. The server:

1. rejects non-POST and oversized/invalid bodies (Zod),
2. applies in-memory per-IP rate limiting,
3. reads `GEMINI_API_KEY` from the server environment only,
4. treats user text as data in the system prompt,
5. requests a JSON response schema,
6. validates the model output with Zod before returning it,
7. times out at 15 seconds,
8. returns structured errors that the client handles by falling back to the local engine with an explicit label.

The client never receives the key and never claims fallback output is live AI.

## Persistence and cloud extension

The shipped demo is local-first: no account, no database, no network calls required. This removes setup friction for judges and keeps student data on their device.

For production multi-device use, `supabase/migrations/` defines:

- `profiles`, `roadmaps`, `roadmap_progress`, `user_projects`, `applications`, `timeline_events`, `weekly_plans`, `agent_messages`
- foreign keys to `auth.users`
- row-level security policies for every table using `auth.uid()`
- an Auth trigger that creates a profile row for a new user
- indexes for the expected access patterns

The mapping from `AppState` to those tables is documented in `supabase/README.md`. The client is intentionally not hard-wired to Supabase so the repo remains runnable with zero credentials.

## Routing

Hash routing (`#/app/dashboard`) is used because it works on any static host, including previews that do not rewrite unknown paths. `vercel.json` also rewrites non-API paths to `index.html`, so deep links work if the router changes later.

## Performance decisions

- Route-level code splitting keeps the initial bundle small; heavy modules load on demand.
- Three.js and Recharts are split into separate chunks and only loaded by the pages that use them.
- The landing scene is lazy and replaced by an inline SVG when reduced motion is requested.
- Recharts charts are decorative summaries with nearby text; no chart is the only source of meaning.
- Fonts are preconnected and system fallbacks are defined.

## Accessibility decisions

- Landmarks (`header`, `nav`, `main`, `footer`), skip links and one `h1` per page.
- Buttons for actions, links for navigation, `aria-current` for the active route.
- Progress bars expose `role="progressbar"` with min/now/max and a label.
- Dialogs use `role="dialog"`, `aria-modal`, labelled titles, focus trap, Escape, focus restore and scroll lock.
- Inputs have labels; errors use `role="alert"`.
- Reduced motion is honoured by Framer Motion and by a CSS fallback.
- Status updates (toasts, chain of actions) use polite live regions.
