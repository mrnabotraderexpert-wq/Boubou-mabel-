// Connexion Supabase Auth (e-mail + mot de passe) sans bibliothèque externe.
const URL_ = "https://opuvlquwmuxnoydzazbw.supabase.co";
const KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wdXZscXV3bXV4bm95ZHphemJ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0NjAwNTMsImV4cCI6MjExMzAzNjA1M30.l-dYfSxtbyZPLhxwiJgSEACK5E9dobyZdK8CsLEILnQ";
const STORE = "boubou-mabel-session";

type Session = { access_token: string; refresh_token: string; expires_at: number; email: string };

function load(): Session | null {
  try { const raw = localStorage.getItem(STORE); return raw ? (JSON.parse(raw) as Session) : null; } catch { return null; }
}
function save(s: Session | null) {
  try { if (s) localStorage.setItem(STORE, JSON.stringify(s)); else localStorage.removeItem(STORE); } catch { /* stockage indisponible */ }
}

async function call(path: string, body: unknown, token?: string) {
  const response = await fetch(`${URL_}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json", Authorization: `Bearer ${token || KEY}` },
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, data: data as Record<string, unknown> };
}

function toSession(data: Record<string, unknown>, fallbackEmail: string): Session | null {
  if (typeof data.access_token !== "string" || typeof data.refresh_token !== "string") return null;
  const expiresIn = typeof data.expires_in === "number" ? data.expires_in : 3600;
  const user = data.user as { email?: string } | undefined;
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + expiresIn,
    email: user?.email || fallbackEmail
  };
}

function friendly(data: Record<string, unknown>, fallback: string): string {
  const raw = String(data.msg || data.error_description || data.message || "");
  if (/invalid login/i.test(raw)) return "E-mail ou mot de passe incorrect.";
  if (/not confirmed/i.test(raw)) return "Confirmez d'abord votre adresse e-mail (lien reçu par e-mail).";
  if (/already registered|already been registered/i.test(raw)) return "Un compte existe déjà avec cet e-mail. Connectez-vous.";
  if (/password/i.test(raw) && /(6|short|weak)/i.test(raw)) return "Mot de passe trop faible (6 caractères minimum).";
  if (/rate limit/i.test(raw)) return "Trop de tentatives. Patientez quelques minutes.";
  return raw || fallback;
}

export function getSessionEmail(): string | null { return load()?.email ?? null; }

export async function signIn(email: string, password: string): Promise<{ error?: string }> {
  const { ok, data } = await call("token?grant_type=password", { email, password });
  const s = ok ? toSession(data, email) : null;
  if (!s) return { error: friendly(data, "Connexion impossible.") };
  save(s);
  return {};
}

export async function signUp(email: string, password: string): Promise<{ error?: string; needsConfirmation?: boolean }> {
  const { ok, data } = await call("signup", { email, password });
  if (!ok) return { error: friendly(data, "Inscription impossible.") };
  const s = toSession(data, email);
  if (s) { save(s); return {}; }
  return { needsConfirmation: true };
}

export async function signOut(): Promise<void> {
  const s = load();
  save(null);
  if (s) { try { await call("logout", {}, s.access_token); } catch { /* ignore */ } }
}

export async function getAccessToken(): Promise<string | null> {
  const s = load();
  if (!s) return null;
  if (s.expires_at - 60 > Math.floor(Date.now() / 1000)) return s.access_token;
  const { ok, data } = await call("token?grant_type=refresh_token", { refresh_token: s.refresh_token });
  const next = ok ? toSession(data, s.email) : null;
  if (!next) { save(null); return null; }
  save(next);
  return next.access_token;
}
