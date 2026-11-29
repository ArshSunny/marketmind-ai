import React, { useEffect, useRef, useState } from "react";
import { Search, Star, ChevronRight, ArrowLeft, Sparkles, RefreshCw } from "lucide-react";
import { marketApi, dataApi } from "../lib/api";
import { Label, Loading, Readout, ChangeReadout, Switch } from "../components/Instrument";
import ConstellationView from "../components/ConstellationView";
import AddToPortfolio from "../components/AddToPortfolio";

const SUGGESTED = ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN", "GOOGL", "META", "NFLX"];

export default function Analyze({ watchlist, refreshWatchlist, jumpToTicker, onJumpHandled }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [foreignOnly, setForeignOnly] = useState(false);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (jumpToTicker) {
      setSelected(jumpToTicker);
      onJumpHandled?.();
    }
  }, [jumpToTicker]);

  useEffect(() => {
    if (!query.trim()) { setResults([]); setForeignOnly(false); return; }
    setSearching(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const r = await marketApi.search(query.trim());
        setResults(r.results || []);
        setForeignOnly(!!r.hadForeignOnly);
      } catch (e) { setResults([]); setForeignOnly(false); }
      setSearching(false);
    }, 350);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  if (selected) {
    return <CompanyDetail ticker={selected} onBack={() => setSelected(null)} onNavigate={setSelected} watchlist={watchlist} refreshWatchlist={refreshWatchlist} />;
  }

  return (
    <div style={{ padding: "0 18px 100px" }}>
      <h1 style={{ fontSize: 24, margin: "18px 0" }}>Stock Analyzer</h1>
      <div style={{ display: "flex", alignItems: "center", gap: 9, background: "var(--casing-raised)", border: "1px solid var(--hairline)", borderRadius: 12, padding: "11px 14px", marginBottom: 18 }}>
        <Search size={15} color="var(--ink-faint)" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search any company"
          style={{ background: "none", border: "none", outline: "none", color: "var(--ink)", fontSize: 13.5, flex: 1 }} />
      </div>

      {searching && <Loading label="Searching…" />}

      {!query.trim() && (
        <>
          <Label>Try one of these</Label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
            {SUGGESTED.map((tk) => (
              <button key={tk} onClick={() => setSelected(tk)} className="mm-btn mm-btn-ghost" style={{ padding: "8px 14px", borderRadius: 999, fontSize: 12.5 }}>
                {tk}
              </button>
            ))}
          </div>
        </>
      )}

      <div style={{ display: "flex", flexDirection: "column" }}>
        {results.map((r) => (
          <button key={r.symbol} onClick={() => setSelected(r.symbol)} style={{ all: "unset", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid var(--hairline)" }}>
            <div>
              <div className="mm-readout" style={{ fontSize: 13 }}>{r.symbol}</div>
              <div style={{ fontSize: 11.5, color: "var(--ink-faint)" }}>{r.name}</div>
            </div>
            <ChevronRight size={16} color="var(--ink-faint)" />
          </button>
        ))}
        {!searching && query.trim() && results.length === 0 && (
          <p style={{ color: "var(--ink-faint)", fontSize: 13, lineHeight: 1.5 }}>
            {foreignOnly
              ? "That matched a non-US listing, which isn't available on this app's free data plan — try its US ticker (e.g. an ADR) if it has one."
              : "No matches."}
          </p>
        )}
      </div>
    </div>
  );
}

function CompanyDetail({ ticker, onBack, onNavigate, watchlist, refreshWatchlist }) {
  const [company, setCompany] = useState(null);
  const [peers, setPeers] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("beginner");
  const [ai, setAi] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [retryTick, setRetryTick] = useState(0);
  const starred = watchlist.includes(ticker);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true); setError(null); setCompany(null); setAi(null);
      try {
        const [c, p] = await Promise.all([marketApi.company(ticker), marketApi.peers(ticker)]);
        if (!cancelled) { setCompany(c); setPeers(p); }
      } catch (e) {
        if (!cancelled) setError(e.message || "Couldn't load this company.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [ticker, retryTick]);

  async function toggleStar() {
    if (starred) await dataApi.removeFromWatchlist(ticker);
    else await dataApi.addToWatchlist(ticker);
    refreshWatchlist();
  }

  async function generate() {
    if (!company) return;
    setLoadingAi(true); setAi(null); setAiError(null);
    try { setAi(await marketApi.explainStock(company, mode)); }
    catch (e) { setAiError(e.message || "Couldn't generate an explanation just now."); }
    finally { setLoadingAi(false); }
  }

  return (
    <div style={{ padding: "16px 18px 100px" }}>
      <button onClick={onBack} className="mm-btn mm-btn-ghost" style={{ border: "none", padding: 0, marginBottom: 16 }}>
        <ArrowLeft size={15} /> Back
      </button>

      {loading && <Loading label="Fetching live data…" />}
      {error && (
        <div style={{ textAlign: "center", padding: "20px 0" }}>
          <p style={{ color: error.includes("US-listed") ? "var(--ink-dim)" : "var(--rust)", fontSize: 13, marginBottom: 10, lineHeight: 1.5 }}>{error}</p>
          {!error.includes("US-listed") && (
            <button onClick={() => setRetryTick((t) => t + 1)} className="mm-btn mm-btn-ghost" style={{ padding: "8px 16px" }}>
              <RefreshCw size={13} /> Try again
            </button>
          )}
        </div>
      )}

      {company && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <h1 style={{ fontSize: 22 }}>{company.name}</h1>
              <p style={{ fontSize: 12, color: "var(--ink-faint)", marginTop: 4 }}>{ticker} · {company.sector}</p>
            </div>
            <button onClick={toggleStar} className={`mm-btn mm-btn-ghost${starred ? " mm-btn-active" : ""}`} style={{ padding: 8 }}>
              <Star size={16} fill={starred ? "var(--brass)" : "none"} />
            </button>
          </div>

          <div style={{ margin: "16px 0" }}>
            <Readout value={company.price?.toFixed(2)} size={28} prefix="$" />
            <div style={{ marginTop: 4 }}><ChangeReadout change={company.change || 0} size={14} /></div>
          </div>

          <Label>Financial Health</Label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 24 }}>
            {[
              ["Revenue", company.financials.revenue],
              ["Growth", company.financials.revenueGrowth != null ? `${company.financials.revenueGrowth.toFixed(1)}%` : null],
              ["Net Margin", company.financials.netMargin != null ? `${company.financials.netMargin.toFixed(1)}%` : null],
              ["P/E Ratio", company.financials.peRatio != null ? `${company.financials.peRatio.toFixed(1)}x` : null],
              ["Market Cap", company.financials.marketCap],
              ["Dividend Yield", company.financials.dividendYield != null ? `${company.financials.dividendYield.toFixed(2)}%` : null],
            ].map(([k, v]) => (
              <div key={k} className="mm-panel" style={{ padding: 12 }}>
                <div className="mm-label" style={{ marginBottom: 4, fontSize: 9.5 }}>{k}</div>
                {v != null
                  ? <div className="mm-readout" style={{ fontSize: 14 }}>{v}</div>
                  : <div style={{ fontSize: 10.5, color: "var(--ink-faint)", lineHeight: 1.4 }}>Not reported for smaller or less-covered companies.</div>}
              </div>
            ))}
          </div>

          <Label>Related Companies</Label>
          <div style={{ marginBottom: 24 }}>
            <ConstellationView center={ticker} peers={peers} onSelectPeer={onNavigate} />
          </div>

          <Label>Recent Events</Label>
          <div style={{ marginBottom: 24 }}>
            {(company.events || []).length === 0 && <p style={{ color: "var(--ink-faint)", fontSize: 12.5 }}>No recent coverage found — smaller or less-followed companies often have limited news flow.</p>}
            {(company.events || []).map((e, i) => (
              <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid var(--hairline)" }}>
                <div style={{ fontSize: 10.5, color: "var(--ink-faint)" }}>{e.date ? new Date(e.date).toLocaleDateString() : ""}</div>
                {e.url ? <a href={e.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700, fontSize: 13, color: "var(--ink)" }}>{e.title}</a>
                  : <div style={{ fontWeight: 700, fontSize: 13 }}>{e.title}</div>}
                <div style={{ fontSize: 12, color: "var(--ink-dim)", marginTop: 2 }}>{e.blurb}</div>
              </div>
            ))}
          </div>

          <AddToPortfolio company={company} ticker={ticker} />

          <Label>AI Explanation</Label>
          <div style={{ marginBottom: 10 }}>
            <Switch options={[{ value: "beginner", label: "Beginner" }, { value: "advanced", label: "Advanced" }]} value={mode} onChange={(v) => { setMode(v); setAi(null); }} />
          </div>
          <div className="mm-panel">
            {!ai && !loadingAi && <button onClick={generate} className="mm-btn mm-btn-primary" style={{ width: "100%" }}><Sparkles size={14} /> Generate Explanation</button>}
            {aiError && !loadingAi && <p style={{ color: "var(--rust)", fontSize: 12.5, marginTop: 10 }}>{aiError}</p>}
            {loadingAi && <Loading label="Thinking…" />}
            {ai && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
                <p style={{ margin: 0 }}>{ai.whatHappened}</p>
                <p style={{ margin: 0, color: "var(--ink-dim)" }}>{ai.whyItMoves}</p>
                <ul style={{ margin: 0, paddingLeft: 18 }}>{(ai.keyFactors || []).map((f, i) => <li key={i}>{f}</li>)}</ul>
                <div style={{ color: "var(--rust)" }}>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>{(ai.risks || []).map((f, i) => <li key={i}>{f}</li>)}</ul>
                </div>
                <button onClick={generate} className="mm-btn mm-btn-ghost" style={{ alignSelf: "flex-start" }}><RefreshCw size={11} /> Regenerate</button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
