import React from "react";

/**
 * An analog instrument gauge (needle sweeping a labeled arc) instead of the
 * generic circular-percentage-ring "AI trust score" pattern.
 */
export default function CredibilityGauge({ score = 50, size = 140 }) {
  const clamped = Math.max(0, Math.min(100, score));
  const angle = -90 + (clamped / 100) * 180; // -90deg (low) to +90deg (high)
  const tone = clamped >= 70 ? "var(--verdigris)" : clamped >= 40 ? "var(--brass)" : "var(--rust)";
  const cx = size / 2;
  const cy = size / 2 + 6;
  const r = size / 2 - 14;

  const arcPoint = (deg) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.sin(rad), cy - r * Math.cos(rad)];
  };
  const [x1, y1] = arcPoint(-90);
  const [x2, y2] = arcPoint(90);
  const needleLen = r - 12;
  const needleRad = (angle * Math.PI) / 180;
  const nx = cx + needleLen * Math.sin(needleRad);
  const ny = cy - needleLen * Math.cos(needleRad);

  return (
    <svg width={size} height={size / 2 + 30} viewBox={`0 0 ${size} ${size / 2 + 30}`}>
      <path d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`} fill="none" stroke="var(--hairline)" strokeWidth="3" strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={tone} strokeWidth="2.5" strokeLinecap="round" style={{ transition: "all 500ms var(--ease-settle)" }} />
      <circle cx={cx} cy={cy} r="4" fill={tone} />
      <text x={cx} y={cy + 24} textAnchor="middle" className="mm-readout" fontSize="20" fill="var(--ink)">{clamped}</text>
      <text x={x1 - 2} y={y1 + 14} textAnchor="start" fontSize="9" fill="var(--ink-faint)" style={{ letterSpacing: "0.05em" }}>LOW</text>
      <text x={x2 + 2} y={y2 + 14} textAnchor="end" fontSize="9" fill="var(--ink-faint)" style={{ letterSpacing: "0.05em" }}>HIGH</text>
    </svg>
  );
}
