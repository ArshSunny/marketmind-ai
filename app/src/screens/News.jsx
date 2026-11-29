import React, { useEffect, useState } from "react";
import { ClipboardPaste } from "lucide-react";
import { marketApi } from "../lib/api";
import { Label, Loading, Badge } from "../components/Instrument";
import CredibilityGauge from "../components/CredibilityGauge";
import TimelineInstrument from "../components/TimelineInstrument";

export default function News() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { setNews(await marketApi.news()); } catch (e) { /* leave empty */ }
      setLoading(false);
    })();
  }, []);

  return (
    <div style={{ padding: "0 18px 100px" }}>
      <h1 style={{ fontSize: 24, margin: "18px 0 4px" }}>News Intelligence</h1>
      <p style={{ fontSize: 12.5, color: "var(--ink-dim)", marginBottom: 18 }}>Refreshed periodically, not live per visit — see the timeline below.</p>

      {news.length > 0 && (
        <div style={{ marginBottom: 22 }}>
          <Label>Timeline</Label>
          <TimelineInstrument events={news} />
        </div>
      )}

      <MisinfoChecker />

      <Label>Latest</Label>
      {loading && <Loading label="Loading cached feed…" />}
      {!loading && news.length === 0 && <p style={{ color: "var(--ink-faint)", fontSize: 12.5 }}>No cached articles yet — the scheduled refresh job hasn't run. Check back after the Worker's cron interval.</p>}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {news.map((n, i) => (
          <div key={i} style={{ padding: "14px 0", borderBottom: "1px solid var(--hairline)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{ fontSize: 10.5, color: "var(--ink-faint)" }}>{n.source} · {n.date ? new Date(n.date).toLocaleDateString() : ""}</span>
              <Badge tone={n.impact === "positive" ? "positive" : n.impact === "negative" ? "negative" : "neutral"}>{n.impact}</Badge>
            </div>
            {n.url ? <a href={n.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)", display: "block" }}>{n.headline}</a>
              : <div style={{ fontWeight: 700, fontSize: 14 }}>{n.headline}</div>}
            <p style={{ fontSize: 12.5, color: "var(--ink-dim)", margin: "6px 0 0" }}>{n.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function MisinfoChecker() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function analyze() {
    if (!text.trim()) return;
    setLoading(true); setResult(null);
    try { setResult(await marketApi.checkMisinfo(text)); } finally { setLoading(false); }
  }

  return (
    <div className="mm-panel" style={{ marginBottom: 26 }}>
      <Label>Misinformation Checker</Label>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3}
        placeholder='Paste a claim, e.g. "This stock could 10x by next month"'
        style={{ width: "100%", background: "var(--casing)", border: "1px solid var(--hairline)", borderRadius: 10, padding: 10, color: "var(--ink)", fontSize: 13, resize: "none", marginBottom: 10 }} />
      <button onClick={analyze} disabled={loading || !text.trim()} className="mm-btn mm-btn-primary" style={{ width: "100%" }}>
        <ClipboardPaste size={14} /> {loading ? "Checking…" : "Check Credibility"}
      </button>
      {result && (
        <div style={{ marginTop: 16, textAlign: "center" }}>
          <CredibilityGauge score={result.credibilityScore ?? 50} />
          <p style={{ fontSize: 12.5, textAlign: "left", marginTop: 6 }}>{result.explanation}</p>
          {[["Source", result.sourceCredibility], ["Evidence", result.evidenceQuality], ["Bias", result.bias], ["Missing info", result.missingInformation], ["Emotional language", result.emotionalLanguage]].map(([k, v]) => (
            <div key={k} style={{ display: "flex", gap: 8, textAlign: "left", fontSize: 11.5, padding: "6px 0", borderTop: "1px solid var(--hairline)" }}>
              <span style={{ color: "var(--ink-faint)", minWidth: 100 }}>{k}</span><span style={{ color: "var(--ink-dim)" }}>{v}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
