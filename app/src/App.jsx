import React, { useEffect, useState } from "react";
import { Sun, Moon, LogOut } from "lucide-react";
import { supabase } from "./lib/supabaseClient";
import { dataApi } from "./lib/api";
import AuthScreen from "./screens/AuthScreen";
import Home from "./screens/Home";
import Analyze from "./screens/Analyze";
import News from "./screens/News";
import Portfolio from "./screens/Portfolio";
import Learn from "./screens/Learn";
import NavDock from "./components/NavDock";

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = not checked yet
  const [theme, setTheme] = useState("dark");
  const [tab, setTab] = useState("home");
  const [watchlist, setWatchlist] = useState([]);
  const [jumpToTicker, setJumpToTicker] = useState(null);

  function goToStock(ticker) {
    setJumpToTicker(ticker);
    setTab("analyze");
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) refreshWatchlist();
  }, [session]);

  useEffect(() => {
    document.body.className = theme === "light" ? "theme-light" : "";
  }, [theme]);

  async function refreshWatchlist() {
    try { setWatchlist(await dataApi.getWatchlist()); } catch (e) { /* not signed in yet, ignore */ }
  }

  if (session === undefined) return null; // brief initial auth check, avoids a flash of the login screen

  return (
    <div className="mm-shell">
      {!session ? (
        <AuthScreen />
      ) : (
        <>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, padding: "14px 18px 0" }}>
            <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="mm-btn mm-btn-ghost" style={{ padding: 8 }}>
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <button onClick={() => supabase.auth.signOut()} className="mm-btn mm-btn-ghost" style={{ padding: 8 }}>
              <LogOut size={14} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: "auto" }}>
            {tab === "home" && <Home watchlist={watchlist} onSelectStock={goToStock} />}
            {tab === "analyze" && <Analyze watchlist={watchlist} refreshWatchlist={refreshWatchlist} jumpToTicker={jumpToTicker} onJumpHandled={() => setJumpToTicker(null)} />}
            {tab === "news" && <News />}
            {tab === "portfolio" && <Portfolio />}
            {tab === "learn" && <Learn />}
          </div>

          <NavDock active={tab} onChange={setTab} />
        </>
      )}
    </div>
  );
}
