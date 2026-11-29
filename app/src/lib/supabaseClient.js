import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  // eslint-disable-next-line no-console
  console.warn(
    "Supabase env vars are missing — copy app/.env.example to app/.env and fill in your project's URL + anon key. Auth and saved data won't work until then."
  );
}

export const supabase = createClient(url || "https://placeholder.supabase.co", anonKey || "placeholder-key");
