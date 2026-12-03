# Deployment

## Target: Vercel

PathPilot is a Vite SPA plus one optional serverless function. No database is required for the demo.

### 1. Pre-flight

```bash
npm install
npm run check          # typecheck, lint, tests, production build
npm run test:e2e       # optional; install browsers first
```

The build must produce `dist/`. `vercel.json` already sets the build command, output directory, headers and SPA rewrites.

### 2. Deploy from Git

1. Push the repository to GitHub/GitLab/Bitbucket.
2. In Vercel, **Add New → Project → Import** the repository.
3. Confirm:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install` (or `npm ci` in CI)
4. Add environment variables (optional):

   | Name | Environments | Notes |
   | --- | --- | --- |
   | `GEMINI_API_KEY` | Production, Preview | **Server only.** Do not prefix with `VITE_`. |
   | `VITE_AI_ENDPOINT` | Any | Only if the endpoint is not `/api/mentor`. |
   | `VITE_SUPABASE_URL` | Any | Only for a Supabase-enabled fork. |
   | `VITE_SUPABASE_ANON_KEY` | Any | Anon key only; RLS must be enabled. |

5. Deploy.

### 3. Deploy from the CLI

```bash
npm i -g vercel
vercel            # preview
vercel --prod     # production
```

Set secrets once:

```bash
vercel env add GEMINI_API_KEY production
```

### 4. Verify the deployment

- [ ] Landing renders without console errors.
- [ ] **Run Arjun's demo journey** reaches the dashboard and the demo badge is visible.
- [ ] Roadmap → complete a stage → dashboard/timeline/report update.
- [ ] Career Agent works with **Live Gemini off** (local engine label).
- [ ] If `GEMINI_API_KEY` is set: turn Live Gemini on and confirm a reply labelled **Live Gemini**.
- [ ] If the key is missing: the app falls back and explicitly says live AI is not configured.
- [ ] Opportunities show `DEMO · not real` only on demo records and **no invented deadlines**.
- [ ] Direct navigation to `/#/app/roadmap` works after refresh.
- [ ] Security headers are present (CSP, HSTS, nosniff, frame denial).
- [ ] Mobile navigation opens, closes with Escape, and remains keyboard accessible.
- [ ] With OS reduced motion enabled, the landing shows the static SVG, not WebGL.

## Optional: Supabase

Use this only when you need authenticated, multi-device persistence beyond the local-first demo.

1. Create a Supabase project.
2. Install the CLI and link the project:
   ```bash
   npm i -g supabase
   supabase login
   supabase link --project-ref <your-project-ref>
   ```
3. Apply the schema:
   ```bash
   supabase db push
   ```
   Or paste `supabase/migrations/20261203000000_init.sql` into the SQL editor.
4. Enable the Auth providers you need (email is enough for a demo). Configure site URL and redirect URLs.
5. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the client build.
6. Implement the small sync adapter described in `supabase/README.md` (the shipped app deliberately runs without it).
7. Run the RLS checks in that document with two different accounts.

**Do not** put a service-role key in the client or in any `VITE_` variable.

## CI

`.github/workflows/ci.yml` runs on pushes and pull requests:

1. install with `npm ci`
2. typecheck
3. lint
4. unit/component tests
5. production build

Playwright is available as `npm run test:e2e`; add `npx playwright install --with-deps chromium` in a dedicated job if your CI budget allows it.

## Rollback

- Vercel keeps immutable deployments: promote the previous deployment from the dashboard.
- The app has no server state to roll back; local browser state remains compatible because `storage.ts` validates and falls back safely on version/shape changes.
- If you change the persisted schema, bump `version` in `storage.ts` and document the migration/fallback behaviour.

## Post-deploy operations

- Monitor function error rate and provider quota.
- Replace best-effort rate limiting with a durable limiter before a public launch.
- Re-check external opportunity directories periodically; the UI tells students to verify at the source.
- Keep dependencies patched and rerun the quality gates.
