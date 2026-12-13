# Omnix frontend

This Next.js app contains the Omnix landing page and content dashboard. The original layout uses a red accent palette across both routes. The Flask server also has a landing page and dashboard using the same palette.

## Run locally

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Start the Flask API on port 5000 for dashboard actions. Set `NEXT_PUBLIC_API_URL` if the API is on another origin, and `NEXT_PUBLIC_DASHBOARD_URL` if the landing page should open another dashboard.

## Vercel

Set the Vercel project's root directory to `frontend` and set `NEXT_PUBLIC_API_URL` to the HTTPS origin of the Flask service, then deploy. The hosted dashboard prompts for the backend's `OMNIX_DASHBOARD_KEY`. Enter the key in the dashboard; keep it out of Vercel's public environment variables. Without an API URL, the hosted dashboard runs in preview mode. The local dashboard still connects to Flask on port 5000 by default.
