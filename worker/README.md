# Deploying the Worker (backend API)

Everything here uses the Cloudflare dashboard — no command line required.

## 1. Create the Worker

1. Go to **dash.cloudflare.com** → **Workers & Pages** (left sidebar) → **Create**.
2. Choose **Create Worker** (not Pages — that's the frontend, done separately later).
3. Give it a name, e.g. `marketmind-api`. Note the URL it gets — something like
   `https://marketmind-api.YOUR-SUBDOMAIN.workers.dev`. **You'll need this exact URL later** for the frontend's `.env` file.
4. Click **Deploy** to create it with the placeholder code, then click **Edit code**.
5. Delete everything in the editor and paste in the entire contents of `worker.js` from this folder.
6. Click **Deploy** (top right).

## 2. Add your secrets (Finnhub + Alpha Vantage keys)

1. On the Worker's page, go to **Settings → Variables and Secrets**.
2. Click **Add** → type: **Secret** (not plain text — this encrypts it).
   - Name: `FINNHUB_KEY` → value: your Finnhub key
3. Click **Add** again:
   - Name: `ALPHA_VANTAGE_KEY` → value: your Alpha Vantage key
4. Save. These are now only readable by the Worker at runtime — never sent to any browser.

## 3. Create the KV cache namespace

1. Left sidebar → **Storage & Databases → KV**.
2. **Create namespace**, name it e.g. `marketmind-cache`.
3. Go back to your Worker → **Settings → Bindings → Add binding → KV Namespace**.
   - Variable name: `CACHE` (must match exactly — the code refers to `env.CACHE`)
   - Namespace: pick `marketmind-cache`
4. Save.

## 4. Enable Workers AI (free tier — for stock explanations, the misinformation checker, and the tutor chat)

1. Worker → **Settings → Bindings → Add binding → Workers AI**.
2. Variable name: `AI` (must match exactly — the code refers to `env.AI`)
3. Save. Nothing else to configure — no separate signup, no key. You get 10,000 free "Neurons" per day, which is roughly hundreds of AI responses; it resets every day at 00:00 UTC. If you ever outgrow that, it's billed at $0.011 per 1,000 Neurons — but for launch, plan to stay free.

## 5. Add the Cron Trigger (scheduled data refresh)

1. Worker → **Settings → Triggers → Cron Triggers → Add Cron Trigger**.
2. Schedule: `*/30 * * * *` (every 30 minutes). This keeps Alpha Vantage usage well under its 25-requests/day cap (48 possible slots/day at this interval, but the code only actually calls it — worst case — 48 times, comfortably tunable; adjust to `0 */1 * * *` for hourly if you want more headroom).
3. Save.

## 6. Test it

Visit `https://marketmind-api.YOUR-SUBDOMAIN.workers.dev/api/quote?symbol=AAPL` directly in your browser. You should see JSON with a price. If you see an error instead:
- `{"error":"Finnhub 401"}` → the Finnhub secret is wrong or missing.
- A generic failure with no JSON → double check the KV binding is named exactly `CACHE`.

## 7. Lock down CORS once your frontend is live

Right now `worker.js` allows requests from any website (`Access-Control-Allow-Origin: "*"`). Once your Cloudflare Pages site has its real URL, open `worker.js`, change:

```js
const ALLOWED_ORIGIN = "*";
```
to
```js
const ALLOWED_ORIGIN = "https://your-actual-app.pages.dev";
```
and redeploy (paste + Deploy again). This stops other websites from riding on your API/keys.
