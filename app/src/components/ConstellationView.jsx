import React, { useState } from "react";

/**
 * A company and its context (sector peers, recent related events) rendered
 * as a small constellation — a center node with satellites arranged on a
 * ring. Deterministic trig-based layout rather than a physics simulation:
 * same visual "constellation" read, far simpler and more predictable than
 * force-directed placement, and never jitters.
 *
 * Ships with a plain list view too (toggle) — required for accessibility,
 * and for tickers with too few relationships for a graph to say much.
 */
export default function ConstellationView({ center, peers = [], onSelectPeer }) {
  const [listMode, setListMode] = useState(peers.length < 2);
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const ringR = size / 2 - 46;

  if (listMode) {
    return (
      <div>
        <ToggleRow listMode={listMode} setListMode={setListMode} disabled={peers.length < 2} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {peers.length === 0 && <p style={{ color: "var(--ink-faint)", fontSize: 12.5 }}>No related companies available for this ticker.</p>}
          {peers.map((p) => (
            <button key={p} onClick={() => onSelectPeer(p)} className="mm-btn mm-btn-ghost" style={{ justifyContent: "space-between", width: "100%" }}>
              <span>{p}</span><span style={{ color: "var(--ink-faint)" }}>→</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <ToggleRow listMode={listMode} setListMode={setListMode} disabled={peers.length < 2} />
      <svg width="100%" viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: size, display: "block", margin: "0 auto" }}>
        {peers.map((p, i) => {
          const angle = (i / peers.length) * Math.PI * 2 - Math.PI / 2;
          const x = cx + ringR * Math.cos(angle);
          const y = cy + ringR * Math.sin(angle);
          return <line key={`l-${p}`} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--hairline)" strokeWidth="1" />;
        })}
        {peers.map((p, i) => {
          const angle = (i / peers.length) * Math.PI * 2 - Math.PI / 2;
          const x = cx + ringR * Math.cos(angle);
          const y = cy + ringR * Math.sin(angle);
          return (
            <g key={p} onClick={() => onSelectPeer(p)} style={{ cursor: "pointer" }}>
              <circle cx={x} cy={y} r="5" fill="var(--verdigris)" />
              <text x={x} y={y - 12} textAnchor="middle" fontSize="11" fontFamily="var(--font-instrument)" fill="var(--ink-dim)">{p}</text>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r="9" fill="var(--brass)" />
        <text x={cx} y={cy + 26} textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="var(--font-instrument)" fill="var(--ink)">{center}</text>
      </svg>
    </div>
  );
}

function ToggleRow({ listMode, setListMode, disabled }) {
  return (
    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
      <button className="mm-btn mm-btn-ghost" disabled={disabled} onClick={() => setListMode((v) => !v)} style={{ fontSize: 11, padding: "5px 10px" }}>
        {listMode ? "Show as map" : "Show as list"}
      </button>
    </div>
  );
}
