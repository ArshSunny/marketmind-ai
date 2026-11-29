import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

export function Badge({ children, tone = "neutral" }) {
  const styles = {
    positive: { color: "var(--verdigris)", background: "var(--verdigris-soft)" },
    negative: { color: "var(--rust)", background: "var(--rust-soft)" },
    brass: { color: "var(--brass)", background: "var(--brass-soft)" },
    neutral: { color: "var(--ink-dim)", background: "var(--hairline)" },
  }[tone];
  return <span className="mm-badge" style={styles}>{children}</span>;
}

export function Switch({ options, value, onChange }) {
  return (
    <div className="mm-switch">
      {options.map((opt) => (
        <button key={opt.value} className={value === opt.value ? "active" : ""} onClick={() => onChange(opt.value)}>
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function Label({ children }) {
  return <div className="mm-label" style={{ marginBottom: 10 }}>{children}</div>;
}

export function Loading({ label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--ink-dim)", fontSize: 12.5, padding: "8px 0" }}>
      <Loader2 size={14} className="mm-spin" color="var(--brass)" />
      {label}
    </div>
  );
}

// A price/percentage readout that visually "rolls" to its new value like a
// mechanical counter, rather than just re-rendering flat text.
export function Readout({ value, size = 15, prefix = "", suffix = "", tone }) {
  const [display, setDisplay] = useState(value);
  const prev = useRef(value);

  useEffect(() => {
    if (prev.current !== value) {
      const id = requestAnimationFrame(() => setDisplay(value));
      prev.current = value;
      return () => cancelAnimationFrame(id);
    }
  }, [value]);

  return (
    <span className="mm-readout" style={{ fontSize: size, color: tone === "positive" ? "var(--verdigris)" : tone === "negative" ? "var(--rust)" : "inherit" }}>
      {prefix}
      <span className="mm-readout-roll" key={display}>{display}</span>
      {suffix}
    </span>
  );
}

export function ChangeReadout({ change, size = 13 }) {
  const up = change >= 0;
  return (
    <Readout value={`${up ? "+" : ""}${change.toFixed(2)}%`} size={size} tone={up ? "positive" : "negative"} />
  );
}

export function IconButton({ icon: Icon, onClick, active, size = 15 }) {
  return (
    <button onClick={onClick} className={`mm-btn mm-btn-ghost${active ? " mm-btn-active" : ""}`} style={{ padding: 9, borderRadius: 10 }}>
      <Icon size={size} />
    </button>
  );
}
