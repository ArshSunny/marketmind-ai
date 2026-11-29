import React, { useMemo } from "react";

/**
 * The ambient "Market Pulse" — a thin horizon line that sits behind the top
 * of the Home screen, like an aircraft attitude indicator. Its gentle tilt
 * and tremor are derived from the day's aggregate change across the assets
 * passed in, rather than being a chart-in-a-card.
 *
 * Kept intentionally subtle — this is atmosphere, not a data visualization
 * someone is meant to read precise values off of.
 */
export default function HorizonLine({ points = [], expanded, height = 90 }) {
  const { pathD, tone } = useMemo(() => {
    const width = 400;
    const mid = height / 2;
    const avgChange = points.length ? points.reduce((s, p) => s + p.change, 0) / points.length : 0;
    const tilt = Math.max(-14, Math.min(14, avgChange * 4));
    const amplitude = 3 + Math.min(10, Math.abs(avgChange) * 2);

    const n = 40;
    const coords = [];
    for (let i = 0; i <= n; i++) {
      const x = (width / n) * i;
      const progress = i / n;
      const tiltOffset = (progress - 0.5) * 2 * tilt;
      const wobble = Math.sin(progress * Math.PI * 3 + avgChange) * amplitude * Math.sin(progress * Math.PI);
      coords.push([x, mid + tiltOffset + wobble]);
    }
    const d = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    return { pathD: d, tone: avgChange >= 0 ? "var(--verdigris)" : "var(--rust)" };
  }, [points, height]);

  return (
    <svg
      viewBox={`0 0 400 ${height}`}
      width="100%"
      height={expanded ? height : height * 0.6}
      preserveAspectRatio="none"
      className="mm-horizon-line"
      style={{ display: "block", opacity: expanded ? 0.9 : 0.45, transition: "opacity 400ms var(--ease-settle), height 400ms var(--ease-settle)" }}
    >
      <line x1="0" y1={height / 2} x2="400" y2={height / 2} stroke="var(--hairline)" strokeWidth="1" />
      <path d={pathD} fill="none" stroke={tone} strokeWidth="1.5" />
    </svg>
  );
}
