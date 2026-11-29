import React, { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { marketApi } from "../lib/api";
import { Switch, Loading } from "../components/Instrument";
import InstrumentDiagram, { hasDiagram } from "../components/InstrumentDiagram";

const PRESETS = [
  { text: "What is inflation?", diagram: "inflation" },
  { text: "What does P/E ratio mean?", diagram: "pe-ratio" },
  { text: "What is diversification?", diagram: "diversification" },
  { text: "Why do stock prices move?", diagram: null },
];

export default function Learn() {
  const [level, setLevel] = useState("beginner");
  const [messages, setMessages] = useState([{ role: "assistant", text: "Ask me anything about markets or investing basics — I'll tailor it to your level.", diagram: null }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [messages, loading]);

  async function send(text, diagram = null) {
    const q = (text ?? input).trim();
    if (!q || loading) return;
    const next = [...messages, { role: "user", text: q, diagram: null }];
    setMessages(next); setInput(""); setLoading(true);
    try {
      const history = next.slice(-6).map((m) => ({ role: m.role, text: m.text }));
      const { reply } = await marketApi.chat(q, level, history);
      setMessages((m) => [...m, { role: "assistant", text: reply, diagram: diagram || detectDiagram(q) }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: "0 18px", display: "flex", flexDirection: "column", height: "100%" }}>
      <h1 style={{ fontSize: 24, margin: "18px 0 12px" }}>Learn</h1>
      <Switch options={[{ value: "beginner", label: "Beginner" }, { value: "intermediate", label: "Intermediate" }, { value: "advanced", label: "Advanced" }]} value={level} onChange={setLevel} />

      <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "12px 0" }} className="mm-scrollbar-hide">
        {PRESETS.map((p) => (
          <button key={p.text} onClick={() => send(p.text, p.diagram)} className="mm-btn mm-btn-ghost" style={{ whiteSpace: "nowrap", fontSize: 11 }}>{p.text}</button>
        ))}
      </div>

      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, paddingBottom: 12 }}>
        {messages.map((m, i) => (
          <div key={i}>
            <div style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
              <div style={{
                maxWidth: "82%", fontSize: 13, lineHeight: 1.5, padding: "10px 13px",
                background: m.role === "user" ? "var(--brass)" : "var(--casing-raised)",
                color: m.role === "user" ? "#17130b" : "var(--ink)",
                border: m.role === "user" ? "none" : "1px solid var(--hairline)",
                borderRadius: m.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
              }}>{m.text}</div>
            </div>
            {m.diagram && hasDiagram(m.diagram) && <InstrumentDiagram slug={m.diagram} />}
          </div>
        ))}
        {loading && <Loading label="Thinking…" />}
      </div>

      <div style={{ display: "flex", gap: 8, padding: "10px 0 18px" }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask anything…"
          style={{ flex: 1, background: "var(--casing-raised)", border: "1px solid var(--hairline)", borderRadius: 12, padding: "11px 14px", color: "var(--ink)", fontSize: 13 }} />
        <button onClick={() => send()} disabled={loading || !input.trim()} className="mm-btn mm-btn-primary" style={{ width: 42, padding: 0 }}>
          <Send size={15} />
        </button>
      </div>
    </div>
  );
}

function detectDiagram(question) {
  const q = question.toLowerCase();
  if (q.includes("p/e") || q.includes("price to earnings") || q.includes("price-to-earnings")) return "pe-ratio";
  if (q.includes("diversif")) return "diversification";
  if (q.includes("inflation")) return "inflation";
  return null;
}
