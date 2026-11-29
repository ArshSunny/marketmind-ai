import React from "react";

/**
 * Renders the daily AI market summary as a dated field dispatch — continuous
 * serif prose, not three separate boxed sub-cards. The "what/why/who"
 * structure is still there, just woven into a single passage.
 */
export default function Dispatch({ date, whatHappened, whyMatters, whoAffected }) {
  return (
    <div className="mm-dispatch">
      <div className="mm-dispatch-meta">Your Briefing — {date}</div>
      <p style={{ margin: "0 0 12px" }}>{whatHappened}</p>
      <p style={{ margin: "0 0 12px", color: "var(--ink-dim)" }}>{whyMatters}</p>
      <p style={{ margin: 0, color: "var(--ink-dim)" }}>{whoAffected}</p>
    </div>
  );
}
