import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { marketApi, dataApi } from "../lib/api";
import { Label, Loading, Readout, ChangeReadout } from "../components/Instrument";

const SECTOR_COLORS = ["var(--brass)", "var(--verdigris)", "#9AA5B8", "#6E7E94", "#C98A4B"];

export default function Portfolio() {
  const [holdings, setHoldings] = useState([]);
  const [quotes, setQuotes] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => { refresh(); }, []);

  async function refresh() {
    setLoading(true);
    const rows = await dataApi.getHoldings();
    setHoldings(rows);
    const q = {};
    await Promise.all(rows.map(async (r) => { try { q[r.ticker] = await marketApi.quote(r.ticker); } catch (e) {} }));
    setQuotes(q);
    setLoading(false);
  }

  async function remove(id) {
    await dataApi.removeHolding(id);
    refresh();
  }

  const rows = useMemo(() => holdings.map((h) => {
    const price = quotes[h.ticker]?.c ?? h.avg_cost;
    const value = h.shares * price;
    const cost = h.shares * h.avg_cost;
    const gainPct = cost ? ((value - cost) / cost) * 100 : 0;
    return { ...h, price, value, gainPct };
  }), [holdings, quotes]);

  const totalValue = rows.reduce((s, r) => s + r.value, 0);
  const bySector = {};
  rows.forEach((r) => { const s = r.sector || "Unclassified"; bySector[s] = (bySector[s] || 0) + r.value; });
  const sectorData = Object.entries(bySector).map(([name, value]) => ({ name, value, pct: totalValue ? (value / totalValue) * 100 : 0 }));
  const maxSector = sectorData.reduce((a, b) => (b.pct > a.pct ? b : a), { pct: 0, name: "" });

  return (
    <div style={{ padding: "0 18px 100px" }}>
      <h1 style={{ fontSize: 24, margin: "18px 0" }}>Portfolio</h1>
      {loading && <Loading label="Loading holdings…" />}

      <div className="mm-panel" style={{ textAlign: "center", marginBottom: 20 }}>
        <div className="mm-label" style={{ marginBottom: 6 }}>Total Value</div>
        <Readout value={totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })} size={30} prefix="$" />
      </div>

      <Label>Holdings</Label>
      <div style={{ marginBottom: 24 }}>
        {rows.length === 0 && !loading && <p style={{ color: "var(--ink-faint)", fontSize: 12.5 }}>No holdings yet — add one from a company page in Analyze.</p>}
        {rows.map((r) => (
          <div key={r.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--hairline)" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div>
                <div className="mm-readout" style={{ fontSize: 13 }}>{r.ticker}</div>
                <div style={{ fontSize: 11, color: "var(--ink-faint)" }}>{r.shares} shares · avg ${Number(r.avg_cost).toFixed(2)}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <Readout value={r.value.toLocaleString(undefined, { maximumFractionDigits: 0 })} size={13} prefix="$" />
                <div><ChangeReadout change={r.gainPct} /></div>
              </div>
            </div>
            <button onClick={() => remove(r.id)} style={{ background: "none", border: "none", color: "var(--ink-faint)", fontSize: 10.5, marginTop: 6, cursor: "pointer", textDecoration: "underline", padding: 0 }}>Remove</button>
          </div>
        ))}
      </div>

      {rows.length > 0 && (
        <>
          <Label>Sector Allocation</Label>
          <div className="mm-panel" style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 14 }}>
            <div style={{ width: 100, height: 100, flexShrink: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sectorData} dataKey="value" nameKey="name" innerRadius={28} outerRadius={48} paddingAngle={3} isAnimationActive={false}>
                    {sectorData.map((s, i) => <Cell key={i} fill={SECTOR_COLORS[i % SECTOR_COLORS.length]} stroke="none" />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ flex: 1 }}>
              {sectorData.map((s, i) => (
                <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, marginBottom: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: SECTOR_COLORS[i % SECTOR_COLORS.length] }} />
                  <span style={{ flex: 1, color: "var(--ink-dim)" }}>{s.name}</span>
                  <span className="mm-readout">{s.pct.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mm-panel" style={{ display: "flex", gap: 8 }}>
            {maxSector.pct > 50 ? <AlertTriangle size={15} color="var(--rust)" style={{ flexShrink: 0 }} /> : <CheckCircle2 size={15} color="var(--verdigris)" style={{ flexShrink: 0 }} />}
            <p style={{ fontSize: 12.5, margin: 0, lineHeight: 1.55 }}>
              {maxSector.pct > 50
                ? `Concentrated in ${maxSector.name} (${maxSector.pct.toFixed(0)}%) — a downturn there would significantly affect your returns.`
                : `Spread across ${sectorData.length} sectors, none above ${maxSector.pct.toFixed(0)}%.`}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
