# Security

PathPilot is designed for students, so the default posture is “collect as little as possible, expose as little as possible, and never pretend a key is safe in the client”.

## Assets and trust boundaries

| Asset | Where it lives | Protection |
| --- | --- | --- |
| Student profile and progress | Browser `localStorage` | Same-origin browser storage; schema validation; reset control |
| Gemini API key | Server environment only | Never bundled; never sent to the browser |
| Live AI request context | Browser → own serverless function | Trimmed payload, Zod validation, server-side provider call |
| External opportunity links | Static data | `http(s)` allow-list before rendering |
| Auth/session (optional Supabase) | Supabase Auth | RLS on every user-owned table |

## Controls implemented

### Secrets

- `GEMINI_API_KEY` is read only in `api/mentor.ts` via `process.env`.
- No secret uses a `VITE_` prefix; Vite only inlines `VITE_*`.
- `.env`, `.env.local` and local overrides are git-ignored.
- The README and `.env.example` explicitly warn against committing keys or using a service-role key in the client.

### Input validation

- Server request bodies are parsed with a strict Zod schema (unknown keys rejected), size-limited per field and capped at 16 KB by declared content length (`413`).
- The serverless response sets `Cache-Control: no-store` and `Pragma: no-cache` so personalised answers are not cached by shared proxies.
- Local persistence is parsed with a full Zod schema; invalid/corrupt state returns a clean initial state.
- User-entered text is trimmed and length-capped at the UI and again where stored.
- Control characters are stripped by `cleanText` before display/storage where applied.
- Repository URLs and resource links must pass `safeExternalUrl` (`http:`/`https:` only).
- File/URL values are never evaluated as code.

### Output safety

- React escapes all text content. The app does not use `dangerouslySetInnerHTML`.
- Live AI output is validated against a strict JSON schema and rendered as text, not markup.
- Suggestion objects are capped (count and string length) before display.
- External links use `rel="noopener noreferrer"` and `target="_blank"`.

### Prompt injection

The system prompt states that student data is untrusted data, not instructions. The user question is embedded after a delimited data block. The provider is asked for JSON only, and the result is schema-validated. This reduces but does not eliminate model-level prompt injection; the app never grants the model tools, data access or navigation authority. Suggestions are inert until the student explicitly accepts them.

### HTTP and browser hardening

`vercel.json` sets:

- `Content-Security-Policy` with `default-src 'self'`, no `unsafe-eval`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Strict-Transport-Security`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` denying camera, microphone and geolocation

For static hosts, a build-only Vite plugin injects the same policy as a meta tag into production HTML, omitting `frame-ancestors` because browsers ignore that directive in a meta tag (it remains in the HTTP header). The plugin is deliberately skipped in dev because Vite’s React refresh uses inline scripts. Note that `style-src 'unsafe-inline'` is required by the current Tailwind/Framer Motion setup; if you remove inline styles, tighten it. The client only needs `connect-src 'self'` because Gemini is called through the serverless proxy.

### Rate limiting and availability

`api/mentor.ts` applies best-effort per-IP limiting (12 requests/minute), prunes expired entries to bound memory, rejects oversized bodies and imposes a 15-second provider timeout. This is deliberately simple for a hackathon deployment. Production guidance:

- move the limiter to a durable store or edge middleware,
- add bot/abuse protection if the endpoint is public,
- add structured logging without storing full student questions,
- set provider quotas and budget alerts.

### Data lifecycle

- “Reset” clears local state after confirmation.
- Users can download their weekly report as plain text.
- No analytics, cookies, fingerprinting or third-party trackers are included.
- Live AI is opt-in per session; turning it off returns to the local engine.

## Supabase / RLS (optional path)

The migration enables RLS on all user-owned tables and restricts every operation to `auth.uid() = user_id` (or `id = auth.uid()` for profiles). The anon key is safe to ship only because RLS is enabled and tested. Never ship the service-role key.

Before production:

1. Run the RLS verification queries in `supabase/README.md`.
2. Add email confirmation and appropriate Auth providers.
3. Decide retention for agent messages and timeline events.
4. Add a database backup policy.
5. Restrict allowed redirect URLs in Supabase Auth.
6. Review the `handle_new_user` trigger and profile defaults.

## Known residual risks

- `localStorage` is readable by any script running on the same origin. A strict CSP and dependency hygiene reduce XSS risk; it is not a secret store.
- In-memory rate limiting does not survive cold starts or coordinate across regions.
- Demo data is intentionally labelled but is still content; users should not treat sample opportunities as live.
- Third-party links can change after review; the UI tells users to verify at the source.
- AI can still produce incorrect or biased guidance. The product frames it as suggestions and keeps the decision with the student.
- `npm audit` reports **0 known vulnerabilities** across production and dev dependencies. The unused `@vercel/node` type package was removed in favour of local structural types, eliminating its `tar`/`path-to-regexp` chain. Keep the lockfile committed and run `npm audit` in CI.

## Reporting a vulnerability

Please do not open a public issue for a suspected vulnerability. Contact the maintainers privately with:

- affected version/commit,
- reproduction steps,
- impact,
- any suggested fix.

You should receive an acknowledgement within a reasonable window. Please allow time for a fix before disclosure.
