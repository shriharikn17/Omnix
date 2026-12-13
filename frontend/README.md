# Omnix frontend

This Next.js app contains the Omnix landing page and content dashboard. The original layout uses a red accent palette across both routes. The Flask server also has a landing page and dashboard using the same palette.

## Run locally

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Start the Flask API on port 5000 for dashboard actions. Set `NEXT_PUBLIC_API_URL` if the API is on another origin, and `NEXT_PUBLIC_DASHBOARD_URL` if the landing page should open another dashboard.
