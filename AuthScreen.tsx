"use client";

import { FormEvent, useState } from "react";
import { signIn, signUp } from "@/lib/auth";

export default function AuthScreen({ onDone }: { onDone: (email: string) => void }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    const cleanEmail = email.trim().toLowerCase();
    if (mode === "in") {
      const result = await signIn(cleanEmail, password);
      if (result.error) setMessage(result.error); else onDone(cleanEmail);
    } else {
      const result = await signUp(cleanEmail, password);
      if (result.error) setMessage(result.error);
      else if (result.needsConfirmation) { setMessage("Compte créé. Ouvrez le lien reçu par e-mail pour le confirmer, puis connectez-vous."); setMode("in"); }
      else onDone(cleanEmail);
    }
    setBusy(false);
  }

  const field = { width: "100%", padding: "12px 14px", marginTop: 10, borderRadius: 10, border: "1px solid #2a3a63", background: "#0a1736", color: "#fff", fontSize: 16 } as const;

  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 20, background: "#050d20", color: "#fff" }}>
      <form onSubmit={submit} style={{ width: "100%", maxWidth: 380 }}>
        <h1 style={{ fontSize: 28, margin: 0, color: "#d4af37" }}>BOUBOU MABEL</h1>
        <p style={{ opacity: 0.8, marginTop: 6 }}>{mode === "in" ? "Connectez-vous pour continuer." : "Créez votre compte."}</p>
        <input style={field} type="email" required autoComplete="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} />
        <input style={field} type="password" required minLength={6} autoComplete={mode === "in" ? "current-password" : "new-password"} placeholder="Mot de passe (6 caractères minimum)" value={password} onChange={e => setPassword(e.target.value)} />
        {message && <p role="alert" style={{ color: "#ffd27a", marginTop: 12 }}>{message}</p>}
        <button disabled={busy} type="submit" style={{ ...field, background: "#d4af37", color: "#050d20", fontWeight: 700, cursor: "pointer", border: "none" }}>
          {busy ? "Patientez…" : mode === "in" ? "Se connecter" : "Créer mon compte"}
        </button>
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMessage(""); }} style={{ background: "none", border: "none", color: "#9db4ff", marginTop: 14, cursor: "pointer", fontSize: 15 }}>
          {mode === "in" ? "Pas de compte ? Créer un compte" : "Déjà un compte ? Se connecter"}
        </button>
      </form>
    </main>
  );
}
