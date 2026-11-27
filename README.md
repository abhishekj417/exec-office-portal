# Executive Office Portal (demo)

A working demo of how a Strategic Projects office can run a CEO's portfolio: a CEO desk, a portfolio tracker, a project workspace with an automatic early warning and a live business-case stress-test, meetings and minutes, a decisions and actions log, the operating rhythm, and a plan for building it on Microsoft 365 without code.

**All names, businesses and figures are invented.** Edits stay in the visitor's browser; "Reset demo data" restores the original data.

## How it works
- **Rules do the checking:** statuses come from dates, so slips and overdue actions are flagged automatically.
- **AI does the drafting:** weekly update, briefs, minutes from notes, reminders, a second opinion on the business case.
- **People make the calls:** "Open in Gmail" fills in an email; nothing is sent until a person presses Send.

## Structure
- `index.html`: the whole portal (no build step).
- `api/ai.js`: optional server function for live AI drafting.

## Turning on live AI (optional)
Without a key, the AI buttons show clearly labelled example outputs.
1. Create an API key in the Claude Console (console.anthropic.com). API use is billed separately from a Claude subscription.
2. In Vercel: **Project → Settings → Environment Variables**, add `ANTHROPIC_API_KEY`, then redeploy.
3. Optional limits: `AI_DAILY_LIMIT_PER_VISITOR` (default 25) and `AI_DAILY_LIMIT_TOTAL` (default 150) requests a day. These limits are best-effort; set a monthly spend limit in the Claude Console as the hard cap.
