# Decisions

## 2026-12-07
- One Next.js (App Router) + Tailwind app, hosted on Vercel Hobby. No separate backend.
- npm with `package-lock.json`, so Vercel installs the same versions.
- Plan for the default date to be 1 Ramadan 1448 (about 8 Feb 2027), since build and judging fall outside Ramadan.
- Prayer times: AlAdhan (no key). City search: Open-Meteo geocoding (no key, non-commercial only, credit required). Both are called from the browser: no proxy route, and rate limits apply per visitor.
- Calculation method is AlAdhan's default for the location; the app shows which one.
- One dark theme, for night shifts and low light. Amber marks the fasting window.
- The plan is one repeating 24-hour day. The scheduler is a pure function (`src/lib/schedule.ts`) with tests.
- Defaults: 7 h sleep target in up to 4 blocks of at least 1 h (bed after getting home first, then night gaps); 30 min buffer around shifts; suhoor 45 min before Fajr; prayers at the first free 10 minutes of their window. These are planning defaults, not medical or religious guidance.
- The day view is a 24-hour dial in plain SVG (no chart library): fasting arc outside, work and sleep ring inside, prayer dots, and prayer times in a row below. It replaced a horizontal bar that read as cluttered.
- A first visit shows Dearborn, Michigan, labelled as an example, so a plan is visible with no input.
- The finished plan opens on its own page (`/plan`) as cards. Its inputs travel after the `#` in the URL, so they are not sent to a server, and are validated on reading.
- Meal ideas call any OpenAI-style chat endpoint with `fetch`, so the model provider is a setting and no SDK is needed. Output is checked for shape; failures fall back to deterministic rules.
- Nutrients: a small table copied from USDA FoodData Central (SR Legacy, public domain), with a live lookup for other foods when `USDA_API_KEY` is set.
- Shared plans live in Neon Postgres. Only the plan inputs, including chosen options, are stored; the delete token is kept hashed, and the token itself stays in the creator's browser. Shared pages are marked no-index.
- Counts are daily totals per action and `?ref=` source: no IPs, cookies or visitor ids.
- Without a database, share links carry the plan after the `#` and counting is off.
- "Save" is the browser's print-to-PDF with a light print style; no image library.
- Clashes are asked one at a time in a bottom sheet before the plan opens; the plan page only lists the answers.
- Calendar: an `.ics` file built in the browser (no calendar sign-in or API). One planned day only, because prayer times move daily. Alerts come from the person's own calendar app, not push notifications.

## AI tools used
- Claude Code (Claude Sonnet 5.5): planning and code, with the Impeccable design skill for the interface.
