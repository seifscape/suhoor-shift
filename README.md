# Suhoor Shift

Plans your Ramadan day (suhoor, prayers, sleep and iftar) around night shifts, long drives and baby wake-ups. Built for BuildGood (Productivity track).  Live: https://suhoor-shift.vercel.app

A planning aid, not medical advice or a religious ruling.

## Run

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Meal ideas

Set `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL` (see `.env.example`). Without them, or if the model fails or a limit is hit, the app uses built-in rules.

Spend and quota: set a spending cap or stay on a no-billing key at your provider. The app limits each visitor to 8 requests in 10 minutes and 300 a day, counted per server instance, so treat it as a brake and not a hard cap.

## Sharing and counts

With `DATABASE_URL` (Neon Postgres) set, shared plans get a short link that the creator can delete, and `/stats` shows anonymous daily totals. Add `?ref=name` to a link you post to see where visits come from. Tables are created on first use. Without a database, sharing puts the plan inside the link and nothing is counted.

## Deploy

1. Push to GitHub.
2. In Vercel, import the repository (framework: Next.js, default settings).
3. Add any variables from `.env.example` under Project Settings, Environment Variables.

Every push to `main` then deploys.
