# Decisions

## 2026-12-07
- One Next.js (App Router) + Tailwind app, hosted on Vercel Hobby. No separate backend.
- npm with `package-lock.json`, so Vercel installs the same versions.
- Plan for the default date to be 1 Ramadan 1448 (about 8 Feb 2027), since build and judging fall outside Ramadan.
- Prayer times: AlAdhan (no key). City search: Open-Meteo geocoding (no key, non-commercial only, credit required). Both are called from the browser: no proxy route, and rate limits apply per visitor.
- Calculation method is AlAdhan's default for the location; the app shows which one.
- One dark theme, for night shifts and low light. Amber marks the fasting window.

## AI tools used
- Claude Code (Claude Sonnet 5.5): planning and code, with the Impeccable design skill for the interface.
