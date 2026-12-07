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

## Deploy

1. Push to GitHub.
2. In Vercel, import the repository (framework: Next.js, default settings).
3. Add any variables from `.env.example` under Project Settings, Environment Variables.

Every push to `main` then deploys.
