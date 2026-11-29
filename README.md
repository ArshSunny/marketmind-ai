# MarketMind AI

Markets, explained in plain English. A mobile-style web app with live quotes,
stock analysis, AI explanations, news, and a personal watchlist/portfolio.

## How it's put together

| Folder      | What it is                                   | Where it runs        |
|-------------|----------------------------------------------|----------------------|
| `app/`      | React + Vite frontend (what people see)      | Cloudflare Pages     |
| `worker/`   | API: quotes, search, news, AI (single file)  | Cloudflare Workers   |
| `supabase/` | Database schema + row-level security         | Supabase             |

Each folder has its own README with setup steps.

## Secrets: never commit these

Real keys live in Cloudflare (Worker secrets) and in a local `app/.env` file.
Both are deliberately excluded from Git. Only `app/.env.example` (placeholders) is tracked.

Worker secrets: `FINNHUB_KEY`, `ALPHA_VANTAGE_KEY`, `TWELVE_DATA_KEY` (optional).

## Deploying the frontend from Git (Cloudflare Pages)

Workers & Pages → Create → Pages → Connect to Git → pick this repo, then:

- Root directory: `app`
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE`

After that, every push to `main` redeploys the site automatically.

## Note

The Worker (`worker/worker.js`) is deployed separately by pasting it into the
Cloudflare dashboard (or with Wrangler); pushing to Git does not update it.

Educational content only. Not financial advice.
