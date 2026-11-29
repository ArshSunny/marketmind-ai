import React from "react";
import { Home, Search, Newspaper, Wallet, GraduationCap } from "lucide-react";

const TABS = [
  { id: "home", label: "Home", icon: Home },
  { id: "analyze", label: "Analyze", icon: Search },
  { id: "news", label: "News", icon: Newspaper },
  { id: "portfolio", label: "Portfolio", icon: Wallet },
  { id: "learn", label: "Learn", icon: GraduationCap },
];

export default function NavDock({ active, onChange }) {
  const activeIndex = TABS.findIndex((t) => t.id === active);

  return (
    <div className="mm-dock" style={{ position: "sticky", flexDirection: "column", padding: 0 }}>
      {/* the needle: a small brass indicator that swings above the active tab */}
      <div
        style={{
          height: 2, width: `${100 / TABS.length}%`, background: "var(--brass)",
          transform: `translateX(${activeIndex * 100}%)`,
          transition: "transform 380ms var(--ease-settle)",
        }}
      />
      <div style={{ display: "flex", padding: "8px 4px calc(8px + env(safe-area-inset-bottom,0px))" }}>
        {TABS.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              style={{ flex: 1, background: "none", border: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "4px 0", cursor: "pointer", color: isActive ? "var(--brass)" : "var(--ink-faint)" }}
            >
              <tab.icon size={18} strokeWidth={isActive ? 2.2 : 1.7} />
              <span className="mm-label" style={{ color: "inherit", fontSize: 9 }}>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
