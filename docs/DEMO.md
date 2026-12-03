# Demo script — Arjun's journey (5 minutes)

## Before the demo

```bash
npm install
npm run dev
```

Open the local URL. No account or API key is needed. If you are on a deployed build, use that URL and confirm the demo badge appears after loading Arjun.

Optional: open DevTools → Network only to show that the local engine path makes no AI request.

## The story

Arjun is a first-year B.Tech CSE student. He knows Python fundamentals and has about two hours a day. He is stuck between “learn more Python” and “what will actually get me an internship?” PathPilot does not tell him who to be; it turns possibilities into evidence he can collect.

## Minute 1 — Problem and promise

On the landing page, point at the headline and the boundary line: **No fake listings · No fake statistics · No forced decisions**.

Say: “Most tools either dump a job list or claim an AI can predict your future. PathPilot shows reasons, a plan, and the next action you can finish today.”

Click **Run Arjun's demo journey**.

## Minute 2 — Dashboard with real derived state

You are on a clearly labelled **Demo profile** dashboard.

Point out:

- Career readiness is derived from skills plus completed work.
- Roadmap progress is 0/N because Arjun has not completed anything yet.
- The **Next best action** panel explains *why* it is recommended.
- Opportunities show **DEMO · not real** or **Verified directory**; no fake deadline.
- The weekly summary card describes what actually happened, not an invented streak.

Say: “Every number on this screen is a function of Arjun's data. Nothing here is a screenshot or a static mock.”

## Minute 3 — Roadmap → real progress

Open **My Roadmap**.

- Show the staged path, durations sized to 2 hours/day, objectives, curated resources, assignments and the project idea.
- Tick a checklist item in the current stage. Point out the readiness counter and dashboard update later.
- Click **Mark stage complete**.

Return to **Dashboard**. Readiness and roadmap progress have changed, and the timeline has a new milestone. This is the core loop.

## Minute 4 — Learning, projects and opportunities

Open **Learning Companion**.

- Skill-gap chart, curated free resources (labelled), and a seven-day plan with two intentional rest days.
- Tick a day or two. The weekly plan completion updates.

Open **Project Builder**.

- Pick a brief, read the problem statement, milestones and publishing guidance.
- Add it to the portfolio and set it to **In progress** or **Completed**.

Open **Opportunities**.

- Show the filter/search and the two kinds of records.
- Click **Why this matches**: the dialog explains reasons and cautions, including “not a selection probability”.
- Save a directory. Note the tracker, and that no deadline is invented.

## Minute 5 — Agent, timeline, report

Open **Career Agent**.

- Ask: “I know Python basics. What should I learn next?”
- The local engine answers from the profile, goal, roadmap and completed work. The badge says **Local engine**.
- Show **Accept / Reject / Modify** on a suggestion. Say: “The student stays in control; the agent cannot silently change the plan.”
- If a server key is configured, toggle **Live Gemini**, ask again, and show the **Live Gemini** badge. If not, keep it off and explain the labelled fallback.

Open **Journey Timeline**. Show the real events and the manual “Add achievement” flow. Emphasise: no invented certificates.

Open **Weekly Report**. Show readiness, checklist progress, plan completion, portfolio, gaps and the next action, then **Download .txt**.

## Closing line

“PathPilot is not a chatbot, a job board or a static dashboard. It is one connected system where a small action changes the roadmap, the readiness map, the timeline, the agent context and the report. Students leave with evidence and a next step — not a prediction.”

## Reset between demos

Use **Reset** in the workspace header and confirm. This clears local data and returns to the landing page. Alternatively, use a private window.

## What to say if asked about AI

- The default engine is deterministic and runs on-device; it is the reliable demo path.
- Live Gemini is opt-in and server-side; the key never reaches the browser.
- The app treats model output as untrusted data, validates it and falls back with a visible label.
- The AI suggests; the student accepts, rejects or modifies.

## What not to claim

- Do not claim PathPilot predicts career success, guarantees selection or knows live deadlines.
- Do not call the demo records real opportunities.
- Do not claim the local engine is a live AI model.
- Do not claim multi-device sync in the shipped demo; that is the documented Supabase extension.
