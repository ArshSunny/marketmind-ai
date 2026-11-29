import React from "react";

/**
 * A small, curated library of hand-designed diagrams for core financial
 * concepts — illustrating instead of just describing. This is a STARTER
 * SET (3 concepts) built as a real, working pattern to extend, not a
 * complete library — adding a new concept means adding one entry below.
 */

function PERatioDiagram() {
  // A balance scale: price on one side, earnings on the other.
  return (
    <svg viewBox="0 0 240 140" width="100%" style={{ maxWidth: 240 }}>
      <line x1="120" y1="20" x2="120" y2="100" stroke="var(--ink-faint)" strokeWidth="2" />
      <line x1="40" y1="45" x2="200" y2="45" stroke="var(--ink-faint)" strokeWidth="2" />
      <line x1="40" y1="45" x2="40" y2="65" stroke="var(--brass)" strokeWidth="1.5" />
      <line x1="200" y1="45" x2="200" y2="35" stroke="var(--verdigris)" strokeWidth="1.5" />
      <rect x="20" y="65" width="40" height="24" rx="4" fill="var(--brass-soft)" stroke="var(--brass)" />
      <text x="40" y="81" textAnchor="middle" fontSize="10" fontFamily="var(--font-instrument)" fill="var(--brass)">PRICE</text>
      <rect x="180" y="12" width="40" height="24" rx="4" fill="var(--verdigris-soft)" stroke="var(--verdigris)" />
      <text x="200" y="28" textAnchor="middle" fontSize="10" fontFamily="var(--font-instrument)" fill="var(--verdigris)">EARNINGS</text>
      <polygon points="120,100 105,120 135,120" fill="var(--ink-faint)" />
      <text x="120" y="135" textAnchor="middle" fontSize="10" fill="var(--ink-dim)">P/E = Price ÷ Earnings</text>
    </svg>
  );
}

function DiversificationDiagram() {
  // Marbles distributed across weighted jars = sectors.
  const jars = [
    { x: 30, filled: 5, color: "var(--brass)" },
    { x: 95, filled: 2, color: "var(--verdigris)" },
    { x: 160, filled: 2, color: "var(--ink-dim)" },
  ];
  return (
    <svg viewBox="0 0 220 120" width="100%" style={{ maxWidth: 220 }}>
      {jars.map((jar, ji) => (
        <g key={ji}>
          <rect x={jar.x} y="40" width="40" height="60" rx="4" fill="none" stroke="var(--ink-faint)" strokeWidth="1.5" />
          {Array.from({ length: jar.filled }).map((_, i) => (
            <circle key={i} cx={jar.x + 10 + (i % 3) * 10} cy={92 - Math.floor(i / 3) * 12} r="4" fill={jar.color} />
          ))}
        </g>
      ))}
      <text x="110" y="115" textAnchor="middle" fontSize="10" fill="var(--ink-dim)">Spread across sectors, not one jar</text>
    </svg>
  );
}

function InflationDiagram() {
  // Same basket, shrinking purchasing power over time.
  return (
    <svg viewBox="0 0 220 110" width="100%" style={{ maxWidth: 220 }}>
      <rect x="20" y="30" width="50" height="50" rx="4" fill="var(--brass-soft)" stroke="var(--brass)" />
      <text x="45" y="60" textAnchor="middle" fontSize="9" fill="var(--brass)">TODAY</text>
      <text x="45" y="95" textAnchor="middle" fontSize="9" fill="var(--ink-dim)">$100</text>
      <line x1="85" y1="55" x2="140" y2="55" stroke="var(--ink-faint)" markerEnd="url(#arrow)" />
      <defs>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--ink-faint)" />
        </marker>
      </defs>
      <rect x="150" y="40" width="38" height="38" rx="4" fill="var(--rust-soft)" stroke="var(--rust)" />
      <text x="169" y="63" textAnchor="middle" fontSize="8.5" fill="var(--rust)">LATER</text>
      <text x="169" y="95" textAnchor="middle" fontSize="9" fill="var(--ink-dim)">same $100</text>
    </svg>
  );
}

const LIBRARY = {
  "pe-ratio": PERatioDiagram,
  "diversification": DiversificationDiagram,
  "inflation": InflationDiagram,
};

export function hasDiagram(slug) {
  return !!LIBRARY[slug];
}

export default function InstrumentDiagram({ slug }) {
  const Diagram = LIBRARY[slug];
  if (!Diagram) return null;
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "12px 0" }}>
      <Diagram />
    </div>
  );
}
