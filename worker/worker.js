/**
 * MarketMind AI — API Worker
 *
 * This is the only thing that ever talks to Finnhub, Alpha Vantage, or the
 * AI model. The frontend never sees any third-party key — it only calls
 * this Worker's /api/* routes.
 *
 * DEPLOY: paste this whole file into a new Cloudflare Worker (dashboard →
 * Workers & Pages → Create → Quick Edit), or `wrangler deploy` if you use
 * the CLI. Full steps in worker/README.md.
 *
 * REQUIRED BINDINGS (set in the Cloudflare dashboard, Worker → Settings):
 *  - Secret:        FINNHUB_KEY
 *  - Secret:        ALPHA_VANTAGE_KEY
 *  - KV namespace:  bind as CACHE
 *  - Workers AI:    bind as AI   (free tier, no key needed — just enable it)
 *  - Cron Trigger:  e.g. "*\/30 * * * *"  (every 30 minutes)
 */

const FINNHUB_BASE = "https://finnhub.io/api/v1";
const ALPHA_BASE = "https://www.alphavantage.co/query";
const TWELVE_DATA_BASE = "https://api.twelvedata.com";
const AI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

// Pre-warmed by the scheduled job so these load instantly with no live call.
const POPULAR_TICKERS = ["NVDA", "TSLA", "AAPL", "MSFT", "AMZN", "GOOGL"];

// Tighten this to your real Pages domain once deployed (see README) instead
// of leaving it wide open to any site.
const ALLOWED_ORIGIN = "https://marketstats-ai.pages.dev";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data, init = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS, ...(init.headers || {}) },
  });
}

async function readJson(request) {
  try { return await request.json(); } catch (e) { return {}; }
}

async function cachedFetch(env, cacheKey, ttlSeconds, fetcher) {
  const cached = await env.CACHE.get(cacheKey, "json");
  if (cached) return cached;
  const data = await fetcher();
  await env.CACHE.put(cacheKey, JSON.stringify(data), { expirationTtl: ttlSeconds });
  return data;
}

class FinnhubError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function finnhub(env, path, params) {
  const qs = new URLSearchParams({ ...params, token: env.FINNHUB_KEY }).toString();
  const res = await fetch(`${FINNHUB_BASE}${path}?${qs}`);
  if (!res.ok) throw new FinnhubError(`Finnhub ${res.status}`, res.status);
  return res.json();
}

async function alphaVantage(env, params) {
  const qs = new URLSearchParams({ ...params, apikey: env.ALPHA_VANTAGE_KEY }).toString();
  const res = await fetch(`${ALPHA_BASE}?${qs}`);
  if (!res.ok) throw new Error(`Alpha Vantage ${res.status}`);
  const data = await res.json();
  if (data["Error Message"] || data["Note"] || data["Information"]) {
    throw new Error(data["Note"] || data["Information"] || data["Error Message"]);
  }
  return data;
}

async function twelveData(env, params) {
  const qs = new URLSearchParams({ ...params, apikey: env.TWELVE_DATA_KEY }).toString();
  const res = await fetch(`${TWELVE_DATA_BASE}/quote?${qs}`);
  if (!res.ok) throw new Error(`Twelve Data ${res.status}`);
  const data = await res.json();
  if (data.status === "error" || data.code >= 400) throw new Error(data.message || "Twelve Data error");
  return data;
}

// Fallback only — used when Finnhub has no coverage for a symbol (mainly
// non-US listings). Mimics Finnhub's { c, dp } quote shape so the rest of
// handleCompany doesn't need to know which provider actually answered.
async function twelveDataQuote(env, symbol) {
  const d = await twelveData(env, { symbol });
  const close = parseFloat(d.close);
  const pct = parseFloat(d.percent_change);
  if (!close) throw new Error("No Twelve Data quote for that symbol");
  return { c: close, dp: isNaN(pct) ? 0 : pct, name: d.name };
}

function sentimentToImpact(label) {
  if (!label) return "neutral";
  const l = label.toLowerCase();
  if (l.includes("bullish")) return "positive";
  if (l.includes("bearish")) return "negative";
  return "neutral";
}

function pickNumber(...vals) {
  return vals.find((v) => typeof v === "number");
}

/* ---------------------------- market data routes --------------------------- */

async function handleQuote(env, symbol) {
  return cachedFetch(env, `quote:${symbol}`, 60, () => finnhub(env, "/quote", { symbol }));
}

// A handful of real US stocks use a dot in their ticker for share class
// (Berkshire's A/B shares etc.) — everything else with a dot is Finnhub's
// way of marking a foreign exchange (8058.T = Tokyo, VOD.L = London...),
// which this app's free data plan doesn't reliably cover. Filtering those
// out of search avoids showing stocks that will just fail when clicked.
const US_DOT_TICKER_ALLOWLIST = new Set(["BRK.A", "BRK.B", "BF.A", "BF.B"]);

async function handleSearch(env, q) {
  return cachedFetch(env, `search:${q.toLowerCase()}`, 3600, async () => {
    const r = await finnhub(env, "/search", { q });
    const all = r.result || [];
    const usResults = all.filter((x) => !x.symbol.includes(".") || US_DOT_TICKER_ALLOWLIST.has(x.symbol));
    return {
      results: usResults.slice(0, 8).map((x) => ({ symbol: x.symbol, name: x.description })),
      hadForeignOnly: usResults.length === 0 && all.length > 0,
    };
  });
}

async function getProfile(env, symbol) {
  return cachedFetch(env, `profile:${symbol}`, 86400, () => finnhub(env, "/stock/profile2", { symbol }));
}
async function getMetric(env, symbol) {
  return cachedFetch(env, `metric:${symbol}`, 3600, () => finnhub(env, "/stock/metric", { symbol, metric: "all" }));
}

async function handleCompany(env, symbol) {
  return cachedFetch(env, `company:${symbol}`, 300, async () => {
    const now = new Date();
    const from14 = new Date(now.getTime() - 14 * 86400000);
    const from45 = Math.floor((now.getTime() - 45 * 86400000) / 1000);
    const to = Math.floor(now.getTime() / 1000);

    const [quote, profile, metric, news, candle] = await Promise.allSettled([
      handleQuote(env, symbol), // shares the same 60s cache as /api/quote — avoids a duplicate raw hit
      getProfile(env, symbol),  // company profile barely changes — cached a full day
      getMetric(env, symbol),   // financial metrics update infrequently — cached an hour
      finnhub(env, "/company-news", { symbol, from: from14.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) }),
      finnhub(env, "/stock/candle", { symbol, resolution: "D", from: from45, to }),
    ]);

    let q = quote.status === "fulfilled" ? quote.value : null;
    let quoteErrStatus = quote.status === "rejected" ? quote.reason?.status : null;
    let fallbackName = null;
    if (quote.status === "rejected") {
      // Transient failure (rate limit / brief network hiccup) — wait a
      // beat so we're not retrying into the exact same limit window,
      // then try once more before giving up.
      await new Promise((r) => setTimeout(r, 500));
      try { q = await handleQuote(env, symbol); }
      catch (e2) { quoteErrStatus = e2?.status ?? quoteErrStatus; }
    }
    // Finnhub genuinely doesn't cover this symbol (mostly non-US listings)
    // — try Twelve Data before giving up, since it has broader global reach.
    if (!q && (quoteErrStatus === 403 || quoteErrStatus === 404) && env.TWELVE_DATA_KEY) {
      try {
        const td = await twelveDataQuote(env, symbol);
        q = { c: td.c, dp: td.dp };
        fallbackName = td.name;
      } catch (e3) { /* Twelve Data doesn't have it either — fall through */ }
    }
    if (!q) {
      if (quoteErrStatus === 403 || quoteErrStatus === 404) {
        throw new Error("No live price data for that symbol — this app's free data plan mainly covers US-listed stocks, so non-US listings often aren't available. If it's a foreign company, try searching for its US ticker (e.g. an ADR) instead.");
      }
      throw new Error("Couldn't reach the market data provider just now — try again in a moment.");
    }
    if (typeof q.c !== "number" || q.c === 0) throw new Error("No live price data for that symbol — this app's free data plan mainly covers US-listed stocks, so non-US listings often aren't available. If it's a foreign company, try searching for its US ticker (e.g. an ADR) instead.");

    const p = profile.status === "fulfilled" ? profile.value : null;
    const m = metric.status === "fulfilled" ? metric.value?.metric || {} : {};
    const n = news.status === "fulfilled" && Array.isArray(news.value) ? news.value : [];
    const cd = candle.status === "fulfilled" ? candle.value : null;
    const series = cd && cd.s === "ok" && Array.isArray(cd.c) && cd.c.length > 2 ? cd.c.map((v, i) => ({ i, v })) : null;

    return {
      ticker: symbol,
      name: p?.name || fallbackName || symbol,
      sector: p?.finnhubIndustry || "Unclassified",
      price: q.c,
      change: typeof q.dp === "number" ? q.dp : 0,
      series,
      financials: {
        revenue: m.revenuePerShareTTM != null ? `$${m.revenuePerShareTTM.toFixed(2)}/share (TTM)` : null,
        revenueGrowth: pickNumber(m.revenueGrowthTTMYoy, m.revenueGrowth3Y) ?? null,
        netMargin: pickNumber(m.netProfitMarginTTM, m.netProfitMargin5Y) ?? null,
        peRatio: pickNumber(m.peBasicExclExtraTTM, m.peTTM) ?? null,
        marketCap: p?.marketCapitalization ? `$${(p.marketCapitalization / 1000).toFixed(2)}B` : null,
        dividendYield: pickNumber(m.dividendYieldIndicatedAnnual, m.currentDividendYieldTTM) ?? null,
      },
      events: n.slice(0, 4).map((a) => ({
        date: a.datetime ? new Date(a.datetime * 1000).toISOString() : null,
        title: a.headline,
        blurb: a.summary ? a.summary.slice(0, 200) : "",
        url: a.url,
      })),
    };
  });
}

async function handlePeers(env, symbol) {
  const data = await cachedFetch(env, `peers:${symbol}`, 86400, async () => {
    try { return await finnhub(env, "/stock/peers", { symbol }); } catch (e) { return []; }
  });
  return Array.isArray(data) ? data.filter((s) => s !== symbol).slice(0, 6) : [];
}

async function handleNews(env) {
  const cached = await env.CACHE.get("news:latest", "json");
  return cached || [];
}

/* -------------------------------- AI routes -------------------------------- */
// All AI calls go through Cloudflare Workers AI (free daily allowance,
// no separate API key) instead of a paid provider. Quality is a notch
// below a frontier model, but it's genuinely $0 to run at this scale.

async function runAI(env, systemPrompt, userText) {
  const result = await env.AI.run(AI_MODEL, {
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userText },
    ],
    max_tokens: 600,
  });
  const raw = result?.response;
  if (typeof raw === "string") return raw.trim();
  if (raw != null) return JSON.stringify(raw); // model returned a non-string shape — stringify rather than crash
  return "";
}

function extractJson(text) {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  try { return JSON.parse(cleaned.slice(start, end + 1)); } catch (e) { return null; }
}

async function handleExplainStock(env, body) {
  const { company, mode } = body;
  const system = `You are a financial-education explainer. Explain, in a ${mode === "advanced" ? "technical, detail-oriented" : "very simple, jargon-free, beginner"} tone, what the given company snapshot suggests, general reasons a stock like this might move, factors to understand, and general risks. Never tell the user to buy, sell, or hold, and never predict a specific future price. Respond ONLY with strict JSON, no markdown fences, in exactly this shape: {"whatHappened":"1-2 sentences","whyItMoves":"1-2 sentences","keyFactors":["short phrase","short phrase","short phrase"],"risks":["short phrase","short phrase"]}`;
  const user = `Company: ${company.name} (${company.ticker}), sector: ${company.sector}. Price: $${company.price}, change: ${company.change}%. Financials: ${JSON.stringify(company.financials)}. Recent events: ${(company.events || []).map((e) => e.title).join("; ") || "none"}.`;
  const text = await runAI(env, system, user);
  return extractJson(text) || { whatHappened: text, whyItMoves: "", keyFactors: [], risks: [] };
}

async function handleCheckMisinfo(env, body) {
  const { text: claim } = body;
  const system = `You are a financial-misinformation checker for media literacy education. Analyze the text for source credibility, evidence quality, possible bias, missing information, and emotional/sensational language. Respond ONLY with strict JSON, no markdown fences: {"credibilityScore": <integer 0-100>, "sourceCredibility":"1 short sentence","evidenceQuality":"1 short sentence","bias":"1 short sentence","missingInformation":"1 short sentence","emotionalLanguage":"1 short sentence","explanation":"1-2 sentences"}`;
  const text = await runAI(env, system, (claim || "").slice(0, 1500));
  return extractJson(text) || { credibilityScore: 50, sourceCredibility: "Unable to assess.", evidenceQuality: "", bias: "", missingInformation: "", emotionalLanguage: "", explanation: text };
}

async function handleChat(env, body) {
  const { message, level, history } = body;
  const system = `You are a financial education tutor. Explain concepts clearly for a ${level || "beginner"} audience (beginner = simple analogy, no jargon; intermediate = practical with some terminology; advanced = technical). Never give personalized investment advice or price predictions — redirect to education instead. Keep answers under 130 words.`;
  const convo = (history || []).map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`).join("\n");
  const text = await runAI(env, system, `${convo}\nUser: ${message}`);
  return { reply: text || "Sorry, I couldn't generate a response just now — try again." };
}

/* ------------------------------- scheduled job ------------------------------ */

async function refreshNews(env, surfaceError) {
  try {
    // Finnhub's general news, on the same free-tier key already used for
    // quotes/search/company data — 60 req/min vs Alpha Vantage's 25/day,
    // so this is far less likely to run dry from normal use.
    const articles = await finnhub(env, "/news", { category: "general" });
    const feed = (articles || []).slice(0, 20).map((a) => ({
      headline: a.headline,
      source: a.source,
      date: a.datetime ? new Date(a.datetime * 1000).toISOString() : null,
      summary: a.summary ? a.summary.slice(0, 220) : "",
      companies: a.related ? a.related.split(",").filter(Boolean).slice(0, 4) : [],
      impact: "neutral", // Finnhub's general feed doesn't include sentiment scoring
      score: null,
      url: a.url,
    }));
    await env.CACHE.put("news:latest", JSON.stringify(feed), { expirationTtl: 3600 * 6 });
    return `ok (${feed.length} articles)`;
  } catch (e) {
    console.error("news refresh failed:", e.message);
    if (surfaceError) throw e;
  }
}

async function refreshPopularQuotes(env) {
  for (const symbol of POPULAR_TICKERS) {
    try {
      const q = await finnhub(env, "/quote", { symbol });
      await env.CACHE.put(`quote:${symbol}`, JSON.stringify(q), { expirationTtl: 1800 });
    } catch (e) { /* keep whatever is already cached */ }
  }
}

/* ---------------------------------- routes ---------------------------------- */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });

    try {
      if (url.pathname === "/api/quote") {
        const symbol = url.searchParams.get("symbol");
        if (!symbol) return json({ error: "symbol required" }, { status: 400 });
        return json(await handleQuote(env, symbol.toUpperCase()));
      }
      if (url.pathname === "/api/search") {
        const q = url.searchParams.get("q");
        return json(q ? await handleSearch(env, q) : { results: [], hadForeignOnly: false });
      }
      if (url.pathname === "/api/company") {
        const symbol = url.searchParams.get("symbol");
        if (!symbol) return json({ error: "symbol required" }, { status: 400 });
        return json(await handleCompany(env, symbol.toUpperCase()));
      }
      if (url.pathname === "/api/peers") {
        const symbol = url.searchParams.get("symbol");
        return json(symbol ? await handlePeers(env, symbol.toUpperCase()) : []);
      }
      if (url.pathname === "/api/news") {
        return json(await handleNews(env));
      }
      // Manual trigger for the same job the cron runs every 30 min — handy
      // for testing right after deploy instead of waiting. Not linked from
      // the app UI; just hit it directly in a browser when you want fresh
      // data immediately.
      if (url.pathname === "/api/admin/refresh-now") {
        const results = await Promise.allSettled([refreshNews(env, true), refreshPopularQuotes(env)]);
        return json({
          ok: true,
          refreshedAt: new Date().toISOString(),
          news: results[0].status === "fulfilled" ? (results[0].value || "ok") : String(results[0].reason),
          quotes: results[1].status === "fulfilled" ? "ok" : String(results[1].reason),
        });
      }
      if (url.pathname === "/api/ai/explain-stock" && request.method === "POST") {
        return json(await handleExplainStock(env, await readJson(request)));
      }
      if (url.pathname === "/api/ai/check-misinfo" && request.method === "POST") {
        return json(await handleCheckMisinfo(env, await readJson(request)));
      }
      if (url.pathname === "/api/ai/chat" && request.method === "POST") {
        return json(await handleChat(env, await readJson(request)));
      }
      return json({ error: "not found" }, { status: 404 });
    } catch (e) {
      return json({ error: e.message || "server error" }, { status: 502 });
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(Promise.all([refreshNews(env), refreshPopularQuotes(env)]));
  },
};
