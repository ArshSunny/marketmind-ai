import React, { useMemo } from "react";

/**
 * A horizontal ruler with news events marked as ticks along time, with a
 * small pulse trace above it — suggests "this happened, then this moved"
 * spatially, without the copy ever asserting causation.
 */
export default function TimelineInstrument({ events = [], onSelect }) {
  const width = 400;
  const height = 90;

  const withPositions = useMemo(() => {
    if (events.length === 0) return [];
    const times = events.map((e) => new Date(e.date).getTime()).filter((t) => !Number.isNaN(t));
    const min = Math.min(...times);
    const max = Math.max(...times);
    const span = Math.max(max - min, 1);
    return events.map((e) => {
      const t = new Date(e.date).getTime();
      const x = Number.isNaN(t) ? width / 2 : 20 + ((t - min) / span) * (width - 40);
      return { ...e, x };
    });
  }, [events]);

  const pulsePath = useMemo(() => {
    const n = 30;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const x = (width / n) * i;
      const y = 26 + Math.sin(i / 4) * 8;
      pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
  }, []);

  if (events.length === 0) return <p style={{ color: "var(--ink-faint)", fontSize: 12.5 }}>No timed events to plot yet.</p>;

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`}>
      <path d={pulsePath} fill="none" stroke="var(--verdigris)" strokeWidth="1.25" opacity="0.6" />
      <line x1="20" y1="60" x2={width - 20} y2="60" stroke="var(--hairline)" strokeWidth="1" />
      {withPositions.map((e, i) => (
        <g key={i} onClick={() => onSelect && onSelect(e)} style={{ cursor: onSelect ? "pointer" : "default" }}>
          <line x1={e.x} y1="54" x2={e.x} y2="66" stroke="var(--brass)" strokeWidth="1.5" />
          <circle cx={e.x} cy="60" r="2.5" fill="var(--brass)" />
        </g>
      ))}
    </svg>
  );
}
