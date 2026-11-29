import React, { useEffect, useState } from "react";
import { marketApi } from "../lib/api";

// Finnhub's free tier doesn't carry raw index quotes (^GSPC etc.), so this
// uses the standard ETF proxies traders use for the same purpose: SPY
// tracks the S&P 500, DIA tracks the Dow, QQQ tracks the Nasdaq-100.
const INDICES = [
  { symbol: "SPY", label: "S&P 500" },
  { symbol: "DIA", label: "Dow" },
  { symbol: "QQQ", label: "Nasdaq" },
];

export default function IndicesTicker() {
  const [quotes, setQuotes] = useState({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const results = {};
      await Promise.all(INDICES.map(async ({ symbol }) => {
        try { results[symbol] = await marketApi.quote(symbol); } catch (e) { /* skip */ }
      }));
      if (!cancelled) setQuotes(results);
    })();
    return () => { cancelled = true; };
  }, []);

  const items = INDICES.map(({ symbol, label }) => {
    const q = quotes[symbol];
    const change = q?.dp;
    const up = typeof change === "number" && change >= 0;
    return (
      <span key={symbol} style={{ display: "inline-flex", alignItems: "baseline", gap: 6, marginRight: 28 }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: "var(--ink-dim)" }}>{label}</span>
        {q ? (
          <>
            <span className="mm-readout" style={{ fontSize: 12 }}>{q.c?.toFixed(2)}</span>
            <span style={{ fontSize: 11, color: up ? "var(--verdigris)" : "var(--rust)" }}>
              {up ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
            </span>
          </>
        ) : <span style={{ fontSize: 11, color: "var(--ink-faint)" }}>—</span>}
      </span>
    );
  });

  return (
    <div style={{ overflow: "hidden", borderBottom: "1px solid var(--hairline)", borderTop: "1px solid var(--hairline)", background: "var(--casing-raised)", padding: "9px 0" }}>
      <div style={{ display: "inline-flex", whiteSpace: "nowrap", animation: "mm-ticker-scroll 22s linear infinite" }}>
        {items}{items}
      </div>
      <style>{`
        @keyframes mm-ticker-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
