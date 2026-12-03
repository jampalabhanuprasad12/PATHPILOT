# Security policy

Please report suspected vulnerabilities privately to the maintainers instead of opening a public issue. Include the affected version/commit, reproduction steps, impact, and any suggested fix.

The full threat model, controls and production hardening guidance are in [`docs/SECURITY.md`](docs/SECURITY.md).

Key points:

- Never commit `GEMINI_API_KEY` or any service-role key.
- Only `VITE_*` values are exposed to the client; never put secrets behind that prefix.
- Live AI is opt-in, server-side and schema-validated.
- The shipped client is local-first; Supabase is an optional documented extension.
- External links are restricted to `http(s)` and opened with `noopener noreferrer`.
