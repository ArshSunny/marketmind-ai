import { supabase } from "./supabaseClient";

const API_BASE = import.meta.env.VITE_API_BASE || "";

async function readErrorMessage(res) {
  try {
    const body = await res.json();
    if (body?.error) return body.error;
  } catch (e) { /* body wasn't JSON, fall through */ }
  return `Request failed (${res.status})`;
}

async function apiGet(path, params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}${path}${qs ? `?${qs}` : ""}`);
  if (!res.ok) throw new Error(await readErrorMessage(res));
  return res.json();
}

async function apiPost(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await readErrorMessage(res));
  return res.json();
}

// ---- Market data + AI, all served through your own Worker ----
export const marketApi = {
  quote: (symbol) => apiGet("/api/quote", { symbol }),
  search: (q) => apiGet("/api/search", { q }),
  company: (symbol) => apiGet("/api/company", { symbol }),
  peers: (symbol) => apiGet("/api/peers", { symbol }),
  news: () => apiGet("/api/news"),
  explainStock: (company, mode) => apiPost("/api/ai/explain-stock", { company, mode }),
  checkMisinfo: (text) => apiPost("/api/ai/check-misinfo", { text }),
  chat: (message, level, history) => apiPost("/api/ai/chat", { message, level, history }),
};

// ---- Per-user saved data, straight to Supabase (protected by RLS) ----
export const dataApi = {
  async getWatchlist() {
    const { data, error } = await supabase.from("watchlist").select("ticker").order("created_at");
    if (error) throw error;
    return data.map((r) => r.ticker);
  },
  async addToWatchlist(ticker) {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) throw new Error("Not signed in");
    const { error } = await supabase.from("watchlist").insert({ ticker, user_id: userData.user.id });
    if (error && error.code !== "23505") throw error; // 23505 = already on watchlist, ignore
  },
  async removeFromWatchlist(ticker) {
    const { error } = await supabase.from("watchlist").delete().eq("ticker", ticker);
    if (error) throw error;
  },
  async getHoldings() {
    const { data, error } = await supabase.from("portfolio_holdings").select("*").order("created_at");
    if (error) throw error;
    return data;
  },
  async addHolding(holding) {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) throw new Error("Not signed in");
    const { error } = await supabase.from("portfolio_holdings").insert({ ...holding, user_id: userData.user.id });
    if (error) throw error;
  },
  async removeHolding(id) {
    const { error } = await supabase.from("portfolio_holdings").delete().eq("id", id);
    if (error) throw error;
  },
};
