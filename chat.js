const URL_ = "https://opuvlquwmuxnoydzazbw.supabase.co";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wdXZscXV3bXV4bm95ZHphemJ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0NjAwNTMsImV4cCI6MjExMzAzNjA1M30.l-dYfSxtbyZPLhxwiJgSEACK5E9dobyZdK8CsLEILnQ";
const $ = id => document.getElementById(id);
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let session = read("bm-session"), history = read("bm-history") || [], voice = false, busy = false, audio = null;

const post = (path, body, token) => fetch(URL_ + path, {
  method: "POST",
  headers: { apikey: KEY, Authorization: "Bearer " + (token || KEY), "Content-Type": "application/json" },
  body: JSON.stringify(body)
});

function keep(d) {
  session = d && d.access_token ? { access: d.access_token, refresh: d.refresh_token, exp: Date.now() / 1000 + d.expires_in } : null;
  localStorage.setItem("bm-session", JSON.stringify(session));
}

async function token() {
  if (session && session.exp - 60 < Date.now() / 1000) {
    const r = await post("/auth/v1/token?grant_type=refresh_token", { refresh_token: session.refresh });
    if (r.ok) keep(await r.json());
    else if (r.status === 400 || r.status === 401) keep(null);
  }
  return session && session.access;
}

function render() {
  $("login").hidden = !!session;
  $("list").hidden = $("send").hidden = !session;
  $("list").replaceChildren(...history.map(m => {
    const p = document.createElement("p");
    p.className = m.role; p.textContent = m.content; return p;
  }));
  $("list").scrollTop = $("list").scrollHeight;
  localStorage.setItem("bm-history", JSON.stringify(history.slice(-60)));
}

async function speak(text) {
  if (!voice) return;
  const r = await post("/functions/v1/speech", { text: text.slice(0, 3000) }, await token());
  if (!r.ok) return;
  if (audio) audio.pause();
  audio = new Audio(URL.createObjectURL(await r.blob()));
  audio.play();
}

$("login").onsubmit = async e => {
  e.preventDefault(); $("err").textContent = "";
  try {
    const r = await post("/auth/v1/token?grant_type=password", { email: $("email").value.trim(), password: $("pass").value });
    if (r.ok) { keep(await r.json()); render(); } else $("err").textContent = "Connexion impossible : vérifiez l’e-mail et le mot de passe.";
  } catch { $("err").textContent = "Pas de connexion Internet."; }
};

$("send").onsubmit = async e => {
  e.preventDefault();
  const content = $("text").value.trim();
  if (!content || busy) return;
  busy = true; $("text").value = "";
  history.push({ role: "user", content }); render();
  let answer;
  try {
    const t = await token();
    if (!t) { render(); return; }
    // Limite serveur : 30 messages et 24 000 caractères
    let recent = history.filter(m => !m.error).slice(-30);
    while (recent.length > 1 && recent.reduce((n, m) => n + m.content.length, 0) > 24000) recent.shift();
    const r = await post("/functions/v1/chat", { messages: recent }, t);
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Erreur du serveur.");
    answer = d.reply;
    history.push({ role: "assistant", content: answer });
  } catch (err) {
    history.push({ role: "assistant", content: "Désolé, " + err.message, error: true });
  } finally { busy = false; }
  render();
  if (answer) speak(answer).catch(() => {});
};

$("text").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("send").requestSubmit(); } };
$("voice").onclick = () => { voice = !voice; $("voice").textContent = voice ? "🔊" : "🔇"; if (!voice && audio) audio.pause(); };
$("reset").onclick = () => { history = []; render(); };
$("out").onclick = () => { keep(null); history = []; render(); };
render();
