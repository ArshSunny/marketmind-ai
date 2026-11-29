import React, { useState } from "react";
import { PlusCircle, X, CheckCircle2 } from "lucide-react";
import { dataApi } from "../lib/api";
import { Label } from "./Instrument";

// Small "+ Add to Portfolio" trigger + modal, dropped onto a company detail
// page. Collects shares and average cost, then writes a holding row via
// dataApi.addHolding — same table Portfolio.jsx reads from, so it shows up
// there immediately next time that screen refreshes.
export default function AddToPortfolio({ company, ticker }) {
  const [open, setOpen] = useState(false);
  const [shares, setShares] = useState("");
  const [avgCost, setAvgCost] = useState(company?.price ? String(company.price) : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  async function save() {
    const sharesNum = parseFloat(shares);
    const costNum = parseFloat(avgCost);
    if (!sharesNum || sharesNum <= 0) { setError("Enter a number of shares greater than 0."); return; }
    if (!costNum || costNum < 0) { setError("Enter a valid average cost."); return; }

    setSaving(true);
    setError(null);
    try {
      await dataApi.addHolding({
        ticker,
        name: company?.name || ticker,
        sector: company?.sector || null,
        shares: sharesNum,
        avg_cost: costNum,
      });
      setDone(true);
      setTimeout(() => { setOpen(false); setDone(false); setShares(""); }, 900);
    } catch (e) {
      setError(e.message === "Not signed in" ? "Sign in to track a portfolio." : (e.message || "Couldn't save that holding."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="mm-btn mm-btn-ghost"
        style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12.5, padding: "9px 14px", borderRadius: 10, marginBottom: 16, width: "100%", justifyContent: "center" }}
      >
        <PlusCircle size={14} /> Add to Portfolio
      </button>

      {open && (
        <div
          onClick={() => !saving && setOpen(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(10,12,16,0.55)", backdropFilter: "blur(3px)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mm-panel"
            style={{ width: "100%", maxWidth: 480, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, padding: 20, paddingBottom: 28 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div className="mm-readout" style={{ fontSize: 15 }}>Add {ticker} to Portfolio</div>
              <button onClick={() => !saving && setOpen(false)} style={{ background: "none", border: "none", color: "var(--ink-faint)", cursor: "pointer", padding: 4 }}>
                <X size={16} />
              </button>
            </div>

            {done ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--verdigris)", fontSize: 13, padding: "10px 0" }}>
                <CheckCircle2 size={16} /> Added to your portfolio.
              </div>
            ) : (
              <>
                <Label>Shares</Label>
                <input
                  type="number" inputMode="decimal" value={shares} onChange={(e) => setShares(e.target.value)}
                  placeholder="e.g. 10" style={inputStyle}
                />
                <div style={{ height: 14 }} />
                <Label>Average Cost (per share)</Label>
                <input
                  type="number" inputMode="decimal" value={avgCost} onChange={(e) => setAvgCost(e.target.value)}
                  placeholder="e.g. 182.50" style={inputStyle}
                />

                {error && <p style={{ color: "var(--rust)", fontSize: 12, marginTop: 12 }}>{error}</p>}

                <button
                  onClick={save} disabled={saving}
                  className="mm-btn mm-btn-primary"
                  style={{ width: "100%", marginTop: 18, padding: "12px 0", borderRadius: 10, fontSize: 13.5, opacity: saving ? 0.6 : 1 }}
                >
                  {saving ? "Saving…" : "Save Holding"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

const inputStyle = {
  width: "100%", background: "var(--casing-raised)", border: "1px solid var(--hairline)",
  borderRadius: 10, padding: "11px 14px", fontSize: 13.5, color: "var(--ink)", outline: "none",
};
