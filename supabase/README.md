# Optional Supabase / Postgres setup

The shipped PathPilot client is **local-first** and runs with no database or account. This folder is the production-ready cloud path for teams that need authenticated, multi-device persistence.

> Nothing here is required for the hackathon demo. Do not ship a service-role key to the browser.

## Contents

- `migrations/20261203000000_init.sql` — tables, foreign keys, indexes, updated-at triggers, Auth profile trigger, RLS policies and grants.

## Tables

| Table | Purpose | Ownership |
| --- | --- | --- |
| `profiles` | Student profile and target career | `id = auth.uid()` |
| `roadmaps` | Generated roadmap stages (JSONB) | `user_id = auth.uid()` |
| `roadmap_progress` | Completed stage/checklist IDs | `user_id = auth.uid()` |
| `user_projects` | Portfolio entries, status, repo URL | `user_id = auth.uid()` |
| `applications` | Opportunity tracker and status | `user_id = auth.uid()` |
| `timeline_events` | Real journey events and manual achievements | `user_id = auth.uid()` |
| `weekly_plans` | Seven-day plans and completion | `user_id = auth.uid()` |
| `agent_messages` | Optional conversation history | `user_id = auth.uid()` |

RLS is enabled on every table, with separate select/insert/update/delete policies scoped to the authenticated owner. Anonymous access is revoked.

## Apply

```bash
npm i -g supabase
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```

Or paste the migration into the Supabase SQL editor for a fresh project.

## Auth

- Enable email/password (or your preferred provider) in Supabase Auth.
- Set the site URL and redirect URLs for your deployment.
- The `on_auth_user_created` trigger inserts a `profiles` row using the user’s `name` metadata. Fill in the rest during onboarding.
- Keep email confirmation on for production.

## Mapping from the local `AppState`

`src/types.ts` is the source of truth. A sync adapter can map:

| AppState | Table |
| --- | --- |
| `profile` | `profiles` (`id` = Auth user id; snake_case columns) |
| `roadmap` | insert a row in `roadmaps` with `career_id`, `stages` and `user_id` |
| `progress` | upsert `roadmap_progress` |
| `projects` | upsert `user_projects` on `(user_id, project_id)` |
| `applications` | upsert `applications` on `(user_id, opportunity_id)` |
| `timeline` | insert/select `timeline_events` |
| `weeklyPlans` | insert/select `weekly_plans`; keep the newest few |
| `messages` | optional insert/select `agent_messages`; apply retention |

Keep the deterministic engine client-side. The database stores state and evidence; it does not need to re-run recommendations. If you later move scoring server-side, reuse the same pure functions and test vectors.

Suggested adapter shape:

```ts
// Only if you choose to enable the cloud path.
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);

// Pull the signed-in user's state, map snake_case → AppState,
// validate it with the same Zod schema used by storage.ts, then hydrate the reducer.
```

Add `@supabase/supabase-js` only when you implement this path. The dependency is intentionally absent from the demo build.

## RLS verification

Run with two accounts (`A` and `B`). Using the SQL editor or a client logged in as A:

```sql
-- Should return exactly A's row.
select * from public.profiles;

-- Should return only A's rows.
select * from public.roadmaps;
select * from public.user_projects;
select * from public.applications;

-- Should fail or affect 0 rows.
update public.profiles set name = 'hacked' where id = '<B user id>';
delete from public.user_projects where user_id = '<B user id>';
```

Also confirm that the anon role cannot read or write:

```sql
set role anon;
select * from public.profiles; -- should be denied / empty
reset role;
```

## Production notes

- Replace the demo’s local-only model only after Auth and RLS are tested.
- Add retention for `agent_messages` and `timeline_events`.
- Back up the database and monitor storage growth.
- Never expose the service-role key. The anon key is acceptable only with RLS enabled.
- Consider a `updated_at`-based conflict strategy or last-write-wins per entity. Document whichever you choose.
