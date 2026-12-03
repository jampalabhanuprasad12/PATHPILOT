# API reference

PathPilot has one optional server endpoint. Everything else runs in the browser.

## `POST /api/mentor`

Serverless proxy to Gemini. The API key is read from `GEMINI_API_KEY` on the server and is never returned to the client.

### Request

`Content-Type: application/json`

```json
{
  "question": "I know Python basics. What should I learn next?",
  "profile": {
    "name": "Arjun",
    "stage": "college",
    "currentClass": "1st year B.Tech CSE",
    "stream": "Science",
    "interests": ["coding", "technology", "problem-solving"],
    "skills": ["python"],
    "studyHours": 2,
    "language": "English"
  },
  "careerTitle": "Python Developer",
  "currentStage": "Programming foundations",
  "gaps": ["sql", "git", "dsa"]
}
```

Validation limits (Zod):

| Field | Rules |
| --- | --- |
| `question` | trimmed, 3–1200 characters |
| `profile.name` | ≤ 80 |
| `profile.stage` | ≤ 30 |
| `profile.currentClass` | ≤ 60 |
| `profile.stream` | ≤ 60 |
| `profile.interests` | ≤ 30 items, each ≤ 50 |
| `profile.skills` | ≤ 40 items, each ≤ 50 |
| `profile.studyHours` | 0–24 |
| `profile.language` | ≤ 40 |
| `careerTitle` | ≤ 80 or `null` |
| `currentStage` | ≤ 120 or `null` |
| `gaps` | ≤ 40 items, each ≤ 50 |

The client does not send the full profile, roadmap, messages or any stored project/application records.

### Success — `200`

```json
{
  "text": "You already have the Python basics, so the highest-value next step is SQL plus one small data project. Spend two sessions on SELECT/JOIN, then build a tiny study-tracker database and write a short README explaining your schema decisions.",
  "suggestions": [
    {
      "label": "Complete the SQL basics section",
      "detail": "One focused session on SELECT, WHERE, JOIN and GROUP BY.",
      "kind": "learn",
      "targetId": "sql"
    },
    {
      "label": "Build the study-tracker brief",
      "detail": "Use the beginner project brief and publish it with a README.",
      "kind": "project",
      "targetId": "study-planner"
    }
  ]
}
```

Response caps: `text` 10–1600 characters, at most 4 suggestions, `kind` is one of `learn | project | opportunity | plan | milestone`. The server validates the model output against this schema before responding.

### Errors

| Status | Meaning | Client behaviour |
| --- | --- | --- |
| `400` | Invalid request body | Falls back to local engine with a label |
| `405` | Method not `POST` | — |
| `429` | More than 12 requests per IP per minute (best effort) | Falls back with a clear message |
| `502` | Provider unavailable, empty or malformed response | Falls back with a label |
| `503` | `GEMINI_API_KEY` is not configured on the deployment | Falls back and says live AI is not configured |
| `504` | Provider timeout (15 s) | Falls back with a timeout label |

Error body:

```json
{ "error": "Human-readable, non-sensitive message." }
```

### Security properties

- No credentials or provider internals are exposed in errors.
- `Content-Type: application/json; charset=utf-8`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- User content is delimited as untrusted data in the prompt.
- In-memory rate limiting is suitable for a demo/small deployment. For production at scale, replace it with a durable store (Upstash Redis, Vercel KV or an edge middleware limiter).

### Local alternative

`askAgent(request, state, useLive=false)` returns a `buildAgentReply` message with `source: "engine"`. This path requires no network and no key, and is what the demo uses by default.
