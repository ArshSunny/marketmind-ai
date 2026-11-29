import React, { useEffect, useState } from "react";
import { marketApi } from "../lib/api";
import HorizonLine from "../components/HorizonLine";
import Dispatch from "../components/Dispatch";
import IndicesTicker from "../components/IndicesTicker";
import { Label, Loading, Readout, ChangeReadout, Badge } from "../components/Instrument";

const POPULAR = ["NVDA", "TSLA", "AAPL", "MSFT", "AMZN", "GOOGL"];

// Illustrative narrative copy — swap for a real generated summary later if
// you want (e.g. call marketApi and have the Worker compose one).
const BRIEFING = {
  whatHappened: "Major indexes climbed for a third straight session as semiconductor and software names led gains, while the Dow lagged on softer industrial results.",
  whyMatters: "A run of stronger-than-expected AI-related earnings is fueling optimism about corporate tech spending, even as investors stay cautious ahead of this week's inflation data.",
  whoAffected: "Growth and tech-heavy portfolios likely saw outsized gains today, while value and industrial-leaning portfolios moved more modestly.",
};

export default function Home({ watchlist, onSelectStock }) {
  const [quotes, setQuotes] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const tickers = Array.from(new Set([...POPULAR, ...watchlist]));
      const results = {};
      await Promise.all(tickers.map(async (tk) => {
        try { results[tk] = await marketApi.quote(tk); } catch (e) { /* skip */ }
      }));
      if (!cancelled) { setQuotes(results); setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [watchlist]);

  const pulsePoints = POPULAR.map((tk) => ({ ticker: tk, change: quotes[tk]?.dp || 0 }));

  return (
    <div style={{ padding: "0 0 100px" }}>
      <IndicesTicker />
      <div style={{ padding: "0 18px" }}>
      <div style={{ margin: "-8px -18px 8px" }}>
        <HorizonLine points={pulsePoints} expanded={false} />
      </div>

      <h1 style={{ fontSize: 24, marginBottom: 18 }}>Today's Markets</h1>

      <Dispatch date={new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })} {...BRIEFING} />

      <div style={{ marginTop: 22 }}>
        <Label>Popular</Label>
        {loading && <Loading label="Reading the instrument…" />}
        <div style={{ display: "flex", flexDirection: "column" }}>
          {POPULAR.map((tk) => {
            const q = quotes[tk];
            return (
              <button key={tk} onClick={() => onSelectStock?.(tk)} style={{ all: "unset", cursor: "pointer", width: "100%", boxSizing: "border-box", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid var(--hairline)" }}>
                <span className="mm-readout" style={{ fontSize: 13 }}>{tk}</span>
                {q ? (
                  <div style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
                    <Readout value={q.c?.toFixed(2)} size={13} prefix="$" />
                    <ChangeReadout change={q.dp || 0} />
                  </div>
                ) : <span style={{ color: "var(--ink-faint)", fontSize: 12 }}>—</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ marginTop: 26 }}>
        <Label>Your Watchlist</Label>
        {watchlist.length === 0 && <p style={{ color: "var(--ink-faint)", fontSize: 12.5 }}>Star a company in Analyze to add it here.</p>}
        {watchlist.filter((tk) => !POPULAR.includes(tk)).map((tk) => {
          const q = quotes[tk];
          return (
            <button key={tk} onClick={() => onSelectStock?.(tk)} style={{ all: "unset", cursor: "pointer", width: "100%", boxSizing: "border-box", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid var(--hairline)" }}>
              <span className="mm-readout" style={{ fontSize: 13 }}>{tk}</span>
              {q ? (
                <div style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
                  <Readout value={q.c?.toFixed(2)} size={13} prefix="$" />
                  <ChangeReadout change={q.dp || 0} />
                </div>
              ) : <span style={{ color: "var(--ink-faint)", fontSize: 12 }}>—</span>}
            </button>
          );
        })}
      </div>

      <p style={{ fontSize: 10.5, color: "var(--ink-faint)", textAlign: "center", marginTop: 24, lineHeight: 1.6 }}>
        Educational content only — not financial advice.
      </p>
      </div>
    </div>
  );
}
