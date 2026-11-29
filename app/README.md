# Running & deploying the frontend

## 1. Local setup

```
cd app
npm install
cp .env.example .env
```

Fill in `.env` with the three values from the other two READMEs:
- `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` — from `supabase/README.md` step 2
- `VITE_API_BASE` — the Worker URL from `worker/README.md` step 1

Then:
```
npm run dev
```
Opens at `http://localhost:5173`. Confirm sign-up/sign-in works (Supabase), and that
Analyze can pull a quote (Worker) before deploying.

## 2. Build

```
npm run build
```
Outputs static files to `app/dist/`.

## 3. Deploy to Cloudflare Pages (pairs naturally with the Worker, same dashboard)

1. **dash.cloudflare.com → Workers & Pages → Create → Pages → Connect to Git**
   (or **Direct Upload** if you'd rather not push to GitHub — just drag in the `dist/` folder after running `npm run build` locally).
2. If using Git: set **Build command** to `npm run build`, **Build output directory** to `dist`, **Root directory** to `app`.
3. Under **Settings → Environment variables**, add the same three `VITE_*` values from your `.env` (these are build-time, baked into the static bundle — that's fine, they're not secret; the anon key is meant to be public, and the Worker URL is just an address).
4. Deploy. You'll get a URL like `https://marketmind-ai.pages.dev`.

## 4. Last step — lock down the Worker's CORS

Now that you have the real Pages URL, go back to `worker/README.md` step 7 and swap
`ALLOWED_ORIGIN` from `"*"` to your actual `.pages.dev` URL, then redeploy the Worker.
