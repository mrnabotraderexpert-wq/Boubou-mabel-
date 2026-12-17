// Valeurs publiques (la clé « anon » est faite pour être dans l'application).
// Les secrets OpenAI et Fish Audio restent dans Supabase, jamais ici.
import { getAccessToken } from "@/lib/auth";

export const SUPABASE_URL = "https://opuvlquwmuxnoydzazbw.supabase.co";
export const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wdXZscXV3bXV4bm95ZHphemJ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0NjAwNTMsImV4cCI6MjExMzAzNjA1M30.l-dYfSxtbyZPLhxwiJgSEACK5E9dobyZdK8CsLEILnQ";

/** Appelle une fonction Edge avec le jeton de l'utilisateur connecté (clé anon à défaut). */
export async function fn(name: "chat" | "speech", init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  return fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    ...init,
    headers: {
      ...(init.headers || {}),
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`
    }
  });
}
