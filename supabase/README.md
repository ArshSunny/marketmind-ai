# Setting up Supabase (accounts + saved data)

Assumes you've already created a Supabase project (steps covered earlier — Project name, database password, region).

## 1. Run the schema

1. In your Supabase project, open **SQL Editor** (left sidebar) → **New query**.
2. Open `schema.sql` from this folder, copy the whole thing, paste it in.
3. Click **Run**. You should see "Success. No rows returned."
4. Check it worked: **Table Editor** (left sidebar) — you should now see `watchlist` and `portfolio_holdings` tables.

## 2. Get your two Supabase values for the frontend

**Settings → API**:
- **Project URL** — looks like `https://xxxxxxxx.supabase.co`
- **anon public** key — a long string starting with `eyJ...`

Both of these go in the frontend's `.env` file (covered in `app/README.md`). As discussed, the anon key is meant to be public — it's not a secret like the Finnhub/Alpha Vantage keys. The Row Level Security policies in `schema.sql` are what actually keep each user's data private, regardless of who can see the anon key.

## 3. Email confirmation (optional but recommended)

By default, Supabase requires email confirmation before a new sign-up can log in. For testing, you can turn this off temporarily:
**Authentication → Providers → Email → toggle "Confirm email" off.**
Turn it back on before real users show up, or configure a custom email sender under **Authentication → Emails** — Supabase's default sender works out of the box but has low sending limits, fine for early testing.

That's it — no other Supabase configuration is required for this app.
