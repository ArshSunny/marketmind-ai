import React, { useState } from "react";
import { Sparkles, Mail, Lock } from "lucide-react";
import { supabase } from "../lib/supabaseClient";

export default function AuthScreen() {
  const [mode, setMode] = useState("signin"); // 'signin' | 'signup'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  async function handleGoogleSignIn() {
    setError(null); setNotice(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) setError(error.message || "Couldn't start Google sign-in.");
    // On success, the browser redirects to Google, then back — App.jsx's
    // onAuthStateChange listener picks up the session automatically.
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null); setNotice(null); setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setNotice("Check your email to confirm your account, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        // onAuthStateChange in App.jsx picks this up automatically.
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "48px 26px 32px" }}>
      <div>
        <div style={{ width: 44, height: 44, borderRadius: 11, background: "var(--brass)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 22 }}>
          <Sparkles size={20} color="#17130b" />
        </div>
        <h1 style={{ fontSize: 32, lineHeight: 1.15, color: "var(--ink)" }}>Markets, explained<br />in plain English.</h1>
        <p style={{ fontFamily: "var(--font-instrument)", fontSize: 13, color: "var(--ink-dim)", marginTop: 14, lineHeight: 1.6 }}>
          Sign in or create an account to save your watchlist and portfolio across devices.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button
          type="button" onClick={handleGoogleSignIn}
          className="mm-btn mm-btn-ghost"
          style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: "12px 0" }}
        >
          <svg width="16" height="16" viewBox="0 0 48 48">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l6-6C34.5 5.5 29.6 3.5 24 3.5 12.7 3.5 3.5 12.7 3.5 24S12.7 44.5 24 44.5 44.5 35.3 44.5 24c0-1.2-.1-2.4-.3-3.5z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.8 1.1 8 3l6-6C34.5 5.5 29.6 3.5 24 3.5c-7.8 0-14.5 4.4-17.7 11.2z"/>
            <path fill="#4CAF50" d="M24 44.5c5.5 0 10.4-1.9 14.2-5.1l-6.6-5.4c-2 1.4-4.6 2.3-7.6 2.3-5.3 0-9.7-3.1-11.3-7.6l-6.5 5C9.5 40 16.2 44.5 24 44.5z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.3 5.7l6.6 5.4C41.4 36.5 44.5 30.9 44.5 24c0-1.2-.1-2.4-.3-3.5z"/>
          </svg>
          Continue with Google
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "2px 0" }}>
          <div style={{ flex: 1, height: 1, background: "var(--hairline)" }} />
          <span style={{ fontSize: 11, color: "var(--ink-faint)" }}>or</span>
          <div style={{ flex: 1, height: 1, background: "var(--hairline)" }} />
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--casing-raised)", border: "1px solid var(--hairline)", borderRadius: 11, padding: "12px 14px" }}>
          <Mail size={15} color="var(--ink-faint)" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com"
            style={{ flex: 1, background: "none", border: "none", outline: "none", color: "var(--ink)", fontSize: 13.5 }} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--casing-raised)", border: "1px solid var(--hairline)", borderRadius: 11, padding: "12px 14px" }}>
          <Lock size={15} color="var(--ink-faint)" />
          <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password"
            style={{ flex: 1, background: "none", border: "none", outline: "none", color: "var(--ink)", fontSize: 13.5 }} />
        </div>

        {error && <p style={{ color: "var(--rust)", fontSize: 12, margin: 0 }}>{error}</p>}
        {notice && <p style={{ color: "var(--verdigris)", fontSize: 12, margin: 0 }}>{notice}</p>}

        <button type="submit" disabled={loading} className="mm-btn mm-btn-primary" style={{ width: "100%", marginTop: 4 }}>
          {loading ? "Please wait…" : mode === "signup" ? "Create Account" : "Sign In"}
        </button>
        <button type="button" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setError(null); setNotice(null); }} className="mm-btn mm-btn-ghost" style={{ width: "100%" }}>
          {mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}
        </button>
      </form>
    </div>
  );
}
