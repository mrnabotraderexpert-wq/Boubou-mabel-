"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { fn } from "@/lib/config";
import { getSessionEmail, signOut } from "@/lib/auth";
import AuthScreen from "@/components/AuthScreen";
import {
  AudioLines, ChevronDown, CircleStop, Menu, Mic, MicOff, Plus,
  Send, Settings2, Sparkles, Volume2, VolumeX, X
} from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };
type SpeechRecognitionResultLike = { 0: { transcript: string }; isFinal: boolean };
type SpeechRecognitionEventLike = { results: ArrayLike<SpeechRecognitionResultLike>; resultIndex: number };
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
};
declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}


const LOCALES: Record<string, string> = {
  fr: "fr-FR", en: "en-US", ar: "ar-SA", es: "es-ES", pt: "pt-BR",
  de: "de-DE", it: "it-IT", zh: "zh-CN", sw: "sw-KE", bm: "fr-ML",
  ha: "ha-NG", yo: "yo-NG", hi: "hi-IN", ja: "ja-JP"
};

function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

const initialMessage: Message = {
  role: "assistant",
  content: "Bonjour ! Je suis BOUBOU MABEL. Je suis là pour réfléchir avec vous, répondre à vos questions et vous aider à concrétiser vos idées. Que pouvons-nous faire ensemble aujourd’hui ?"
};

function Chat() {
  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const [speechStatus, setSpeechStatus] = useState("Prêt");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speechConfigured, setSpeechConfigured] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState("auto");
  const [preferredLanguage, setPreferredLanguage] = useState("auto");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceModeRef = useRef(false);
  const busyRef = useRef(false);
  const speakingRef = useRef(false);
  const finalTranscriptRef = useRef("");
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sendMessageRef = useRef<(text: string) => Promise<void>>(async () => {});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("boubou-mabel-history") || localStorage.getItem("nayro-history");
      if (saved) {
        const parsed = JSON.parse(saved) as Message[];
        if (Array.isArray(parsed) && parsed.length) setMessages(parsed);
        localStorage.setItem("boubou-mabel-history", JSON.stringify(parsed));
      }
      const savedLanguage = localStorage.getItem("boubou-mabel-language") || localStorage.getItem("nayro-language");
      if (savedLanguage && ["auto", "fr", "en", "ar", "es", "pt", "de", "it", "zh", "sw", "bm", "ha", "yo", "hi", "ja"].includes(savedLanguage)) {
        setPreferredLanguage(savedLanguage);
        localStorage.setItem("boubou-mabel-language", savedLanguage);
      }
    } catch { /* ignore invalid local history */ }
  }, []);

  useEffect(() => {
    localStorage.setItem("boubou-mabel-language", preferredLanguage);
  }, [preferredLanguage]);

  useEffect(() => {
    localStorage.setItem("boubou-mabel-history", JSON.stringify(messages.slice(-60)));
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    let active = true;
    fn("speech").then(response => response.json()).then(data => {
      if (active) setSpeechConfigured(Boolean(data.configured));
    }).catch(() => { if (active) setSpeechConfigured(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => setAvailableVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => { window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  useEffect(() => () => {
    voiceModeRef.current = false;
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    recognitionRef.current?.abort?.();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    audioRef.current?.pause();
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
  }, []);

  async function speak(text: string) {
    if (!voiceEnabled) return;
    stopSpeaking();

    if (speechConfigured) {
      try {
        const response = await fn("speech", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: text.replace(/[*_#`>~|]+/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, 3000) })
        });
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || "La voix personnalisée est indisponible.");
        }
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        audioUrlRef.current = audioUrl;
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        audio.onplay = () => { speakingRef.current = true; setSpeaking(true); };
        audio.onended = () => { speakingRef.current = false; setSpeaking(false); URL.revokeObjectURL(audioUrl); audioUrlRef.current = null; audioRef.current = null; };
        audio.onerror = () => { speakingRef.current = false; setSpeaking(false); URL.revokeObjectURL(audioUrl); audioUrlRef.current = null; audioRef.current = null; };
        const playbackEnded = new Promise<void>(resolve => {
          audio.addEventListener("ended", () => resolve(), { once: true });
          audio.addEventListener("error", () => resolve(), { once: true });
        });
        await audio.play();
        await playbackEnded;
        return;
      } catch (error) {
        console.error("BOUBOU MABEL custom voice playback:", error);
      }
    }

    if (!("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    const localeByLanguage: Record<string, string> = {
      auto: typeof navigator !== "undefined" ? navigator.language : "fr-FR",
      fr: "fr-FR", en: "en-US", ar: "ar-SA", es: "es-ES", pt: "pt-BR",
      de: "de-DE", it: "it-IT", zh: "zh-CN", sw: "sw-KE", bm: "fr-ML",
      ha: "ha-NG", yo: "yo-NG", hi: "hi-IN", ja: "ja-JP"
    };
    const targetLanguage = speechLanguage === "auto" ? localeByLanguage[preferredLanguage] || localeByLanguage.auto : speechLanguage;
    const languagePrefix = targetLanguage.toLowerCase().split("-")[0];
    const selectedVoice = availableVoices.find(v => v.lang.toLowerCase().startsWith(languagePrefix))
      || availableVoices.find(v => v.lang.toLowerCase().startsWith("fr"));
    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.lang = selectedVoice?.lang || targetLanguage;
    utterance.rate = 0.96;
    utterance.pitch = 1.02;
    utterance.onstart = () => { speakingRef.current = true; setSpeaking(true); };
    await new Promise<void>(resolve => {
      utterance.onend = () => { speakingRef.current = false; setSpeaking(false); resolve(); };
      utterance.onerror = () => { speakingRef.current = false; setSpeaking(false); resolve(); };
      window.speechSynthesis.speak(utterance);
    });
  }

  async function sendMessage(text = input) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    const next = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(next);
    setInput("");
    busyRef.current = true;
    setBusy(true);
    try {
      const response = await fn("chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-30), preferredLanguage })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Impossible de joindre BOUBOU MABEL.");
      const answer = String(data.reply || "");
      setMessages(prev => [...prev, { role: "assistant", content: answer }]);
      if (voiceModeRef.current) stopListening();
      await speak(answer);
      if (voiceModeRef.current) {
        window.setTimeout(() => { if (voiceModeRef.current) startListening(); }, 250);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Une erreur est survenue.";
      setMessages(prev => [...prev, { role: "assistant", content: `Désolé, ${message}` }]);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  sendMessageRef.current = sendMessage;

  async function startNativeListening() {
    try {
      const { SpeechRecognition } = await import("@capacitor-community/speech-recognition");
      const available = await SpeechRecognition.available();
      if (!available.available) {
        setSpeechStatus("Reconnaissance vocale indisponible sur cet appareil");
        setVoiceMode(false); voiceModeRef.current = false;
        return;
      }
      const permission = await SpeechRecognition.requestPermissions();
      if (permission.speechRecognition !== "granted") {
        setSpeechStatus("Autorisez le micro dans les réglages de l'application");
        setVoiceMode(false); voiceModeRef.current = false;
        return;
      }
      await SpeechRecognition.removeAllListeners();
      finalTranscriptRef.current = "";
      const language = speechLanguage === "auto"
        ? (preferredLanguage !== "auto" && LOCALES[preferredLanguage]) || (typeof navigator !== "undefined" ? navigator.language : "fr-FR")
        : speechLanguage;
      await SpeechRecognition.addListener("partialResults", (data: { matches?: string[] }) => {
        const text = (data.matches?.[0] || "").trim();
        if (!text) return;
        finalTranscriptRef.current = text;
        setInput(text);
        setSpeechStatus("Parlez, BOUBOU MABEL vous écoute");
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          const completed = finalTranscriptRef.current.trim();
          finalTranscriptRef.current = "";
          silenceTimerRef.current = null;
          if (!completed) return;
          stopListening();
          setInput("");
          void sendMessageRef.current(completed);
        }, 1400);
      });
      await SpeechRecognition.addListener("listeningState", (data: { status: string }) => {
        if (data.status !== "stopped") return;
        setListening(false);
        if (voiceModeRef.current && !busyRef.current && !speakingRef.current && !silenceTimerRef.current) {
          window.setTimeout(() => { if (voiceModeRef.current && !busyRef.current && !speakingRef.current) startListening(); }, 400);
        }
      });
      setListening(true);
      setSpeechStatus("Je vous écoute…");
      await SpeechRecognition.start({ language, partialResults: true, popup: false });
    } catch (error) {
      console.error("BOUBOU MABEL dictée native:", error);
      setListening(false);
      setSpeechStatus("La dictée vocale a échoué");
    }
  }

  function startListening() {
    if (isNativeApp()) { void startNativeListening(); return; }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setSpeechStatus("Dictée non prise en charge par ce navigateur");
      setVoiceMode(false);
      voiceModeRef.current = false;
      alert("La dictée vocale n'est pas prise en charge par ce navigateur. Essayez Chrome.");
      return;
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.abort?.(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }
    const recognition = new Recognition();
    const localeByLanguage: Record<string, string> = {
      auto: typeof navigator !== "undefined" ? navigator.language : "fr-FR",
      fr: "fr-FR", en: "en-US", ar: "ar-SA", es: "es-ES", pt: "pt-BR",
      de: "de-DE", it: "it-IT", zh: "zh-CN", sw: "sw-KE", bm: "fr-ML",
      ha: "ha-NG", yo: "yo-NG", hi: "hi-IN", ja: "ja-JP"
    };
    recognition.lang = speechLanguage === "auto" ? localeByLanguage[preferredLanguage] || localeByLanguage.auto : speechLanguage;
    recognition.continuous = true;
    recognition.interimResults = true;
    finalTranscriptRef.current = "";
    recognition.onresult = (event) => {
      let interim = "";
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript || "";
        if (result?.isFinal) finalTranscriptRef.current += `${transcript} `;
        else interim += transcript;
      }
      const combined = `${finalTranscriptRef.current}${interim}`.trim();
      setInput(combined);
      if (finalTranscriptRef.current.trim()) {
        setSpeechStatus("Parlez, BOUBOU MABEL vous écoute");
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          const completed = finalTranscriptRef.current.trim();
          finalTranscriptRef.current = "";
          silenceTimerRef.current = null;
          if (!completed) return;
          stopListening();
          setInput("");
          void sendMessageRef.current(completed);
        }, 1100);
      }
    };
    recognition.onerror = (event) => {
      if (event?.error && event.error !== "no-speech" && event.error !== "aborted") {
        setSpeechStatus(`Micro : ${event.error}`);
      }
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      if (voiceModeRef.current && !busyRef.current && !speakingRef.current && !silenceTimerRef.current) {
        window.setTimeout(() => { if (voiceModeRef.current && !busyRef.current && !speakingRef.current) startListening(); }, 350);
      }
    };
    recognitionRef.current = recognition;
    setListening(true);
    setSpeechStatus("Je vous écoute…");
    try { recognition.start(); } catch { setListening(false); }
  }

  function stopListening() {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (isNativeApp()) {
      void import("@capacitor-community/speech-recognition")
        .then(m => m.SpeechRecognition.stop())
        .catch(() => { /* déjà arrêté */ });
    }
    const activeRecognition = recognitionRef.current;
    recognitionRef.current = null;
    if (activeRecognition) {
      try { activeRecognition.stop(); } catch { /* already stopped */ }
    }
    setListening(false);
    setSpeechStatus("Micro en pause");
  }

  function toggleVoiceMode() {
    const next = !voiceModeRef.current;
    voiceModeRef.current = next;
    setVoiceMode(next);
    if (next) {
      stopSpeaking();
      setSpeechStatus("Activation du mode vocal…");
      startListening();
    } else {
      stopListening();
      stopSpeaking();
      setSpeechStatus("Mode vocal désactivé");
    }
  }

  function stopSpeaking() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    speakingRef.current = false;
    setSpeaking(false);
  }

  function newConversation() {
    stopSpeaking();
    setMessages([initialMessage]);
    setInput("");
    localStorage.removeItem("boubou-mabel-history");
    setMobileMenu(false);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void sendMessage();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  const suggestions = [
    "Aide-moi à développer une idée de projet",
    "Explique-moi un sujet simplement",
    "Aide-moi à écrire un texte professionnel"
  ];

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-symbol"><AudioLines size={23} strokeWidth={2.2} /></div>
          <div><strong>BOUBOU MABEL</strong><span>THINK BEYOND</span></div>
          <button className="icon-button close-menu" onClick={() => setMobileMenu(false)} aria-label="Fermer le menu"><X size={19}/></button>
        </div>
        <button className="new-chat" onClick={newConversation} type="button"><Plus size={18}/> Nouvelle conversation</button>
        <div className="side-label">VOTRE ESPACE</div>
        <div className="side-note"><Sparkles size={16}/> Une intelligence à vos côtés.</div>
        <div className="sidebar-bottom">
          <div className="status-dot"/>
          <div><b>BOUBOU MABEL est prêt</b><span>Assistant IA</span></div>
          <button className="icon-button" onClick={() => setShowSettings(v => !v)} aria-label="Paramètres" aria-expanded={showSettings}><Settings2 size={18}/></button>
        </div>
      </aside>

      {mobileMenu && <button className="scrim" onClick={() => setMobileMenu(false)} aria-label="Fermer le menu"/>}

      <section className="main-panel">
        <header className="topbar">
          <div className="top-left">
            <button className="icon-button mobile-menu-button" onClick={() => setMobileMenu(true)} aria-label="Ouvrir le menu" aria-expanded={mobileMenu}><Menu size={21}/></button>
            <div className="mobile-brand">BOUBOU MABEL <span>AI</span></div>
            <div className="model-pill"><span className="live-dot"/> Assistant intelligent <ChevronDown size={14}/></div>
          </div>
          <div className="top-actions">
            <span className="secure-label">Votre espace IA</span>
            <button className={`voice-toggle ${voiceEnabled ? "active" : ""}`} onClick={() => { setVoiceEnabled(v => !v); if (voiceEnabled) stopSpeaking(); }} title="Activer ou couper la lecture vocale">
              {voiceEnabled ? <Volume2 size={17}/> : <VolumeX size={17}/>}
              <span>Voix</span>
            </button>
          </div>
        </header>

        <div className="conversation" ref={scrollRef}>
          {messages.length === 1 && (
            <div className="welcome">
              <div className="orb"><div className="orb-core"><AudioLines size={35}/></div></div>
              <div className="eyebrow"><span/> L'INTELLIGENCE À VOTRE PORTÉE</div>
              <h1>Allons au-delà<br/><em>des limites.</em></h1>
              <p>Je suis BOUBOU MABEL. Posez vos questions, partagez vos idées et construisons quelque chose de grand ensemble.</p>
              <div className="suggestions">
                {suggestions.map(s => <button key={s} onClick={() => void sendMessage(s)}>{s}<span>↗</span></button>)}
              </div>
            </div>
          )}

          <div className="message-list">
            {messages.slice(messages.length === 1 ? 1 : 0).map((message, index) => (
              <div className={`message-row ${message.role}`} key={`${index}-${message.role}`}>
                {message.role === "assistant" && <div className="avatar"><AudioLines size={17}/></div>}
                <div className="message-content">
                  <div className="message-name">{message.role === "assistant" ? "BOUBOU MABEL" : "VOUS"}</div>
                  <div className="message-text">{message.content}</div>
                  {message.role === "assistant" && (
                    <div className="message-tools">
                      <button onClick={() => speak(message.content)} title="Écouter cette réponse"><Volume2 size={14}/> Écouter</button>
                      {speaking && <button onClick={stopSpeaking} title="Arrêter la lecture"><CircleStop size={14}/> Arrêter</button>}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && <div className="message-row assistant"><div className="avatar"><AudioLines size={17}/></div><div className="typing"><i/><i/><i/> <span>BOUBOU MABEL réfléchit…</span></div></div>}
          </div>
        </div>

        {(listening || speaking || busy || voiceMode) && (
          <div className={`activity-strip ${listening ? "is-listening" : speaking ? "is-speaking" : busy ? "is-thinking" : "is-ready"}`} role="status" aria-live="polite">
            <span className="activity-orb"><i/><i/><i/><i/><i/></span>
            <span>{listening ? "BOUBOU MABEL vous écoute" : speaking ? "BOUBOU MABEL vous répond" : busy ? "BOUBOU MABEL réfléchit" : "Conversation vocale prête"}</span>
            {voiceMode && <span className="activity-tag">MODE VOCAL</span>}
          </div>
        )}

        <div className="composer-wrap">
          {showSettings && (
            <div className="settings-popover">
              <b>Langues de BOUBOU MABEL</b>
              <label htmlFor="preferred-language">Langue des réponses</label>
              <select id="preferred-language" value={preferredLanguage} onChange={e => setPreferredLanguage(e.target.value)}>
                <option value="auto">Automatique (détecter la langue du message)</option>
                <option value="fr">Français</option>
                <option value="en">English</option>
                <option value="ar">العربية</option>
                <option value="es">Español</option>
                <option value="pt">Português</option>
                <option value="de">Deutsch</option>
                <option value="it">Italiano</option>
                <option value="zh">中文（简体）</option>
                <option value="sw">Kiswahili</option>
                <option value="bm">Bamanankan (Bambara)</option>
                <option value="ha">Hausa</option>
                <option value="yo">Yorùbá</option>
                <option value="hi">हिन्दी</option>
                <option value="ja">日本語</option>
              </select>
              <label htmlFor="speech-language">Langue de dictée et de lecture vocale</label>
              <select id="speech-language" value={speechLanguage} onChange={e => setSpeechLanguage(e.target.value)}>
                <option value="auto">Automatique (langue de l'appareil)</option>
                <option value="fr-FR">Français</option>
                <option value="en-US">English</option>
                <option value="ar-SA">العربية</option>
                <option value="es-ES">Español</option>
                <option value="pt-BR">Português</option>
                <option value="de-DE">Deutsch</option>
                <option value="it-IT">Italiano</option>
                <option value="zh-CN">中文</option>
                <option value="sw-KE">Kiswahili</option>
              </select>
              <p>Le choix de langue est mémorisé sur cet appareil. En mode automatique, BOUBOU MABEL répond dans la langue de votre dernier message. La disponibilité de la dictée et des voix dépend du navigateur et du fournisseur vocal.</p>
              <p>{speechConfigured ? "Voix personnalisée BOUBOU MABEL activée. Les réponses sont générées avec votre voix clonée." : "Mode provisoire : la lecture utilise la voix disponible sur l'appareil. Configurez le fournisseur vocal pour activer votre voix clonée."}</p>
            </div>
          )}
          <form className="composer" onSubmit={onSubmit}>
            <textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={onKeyDown} placeholder="Écrivez votre message à BOUBOU MABEL…" rows={1} aria-label="Votre message"/>
            <div className="composer-bottom">
              <div className="composer-hint">
                <button type="button" className={`round-tool ${listening ? "recording" : ""}`} onClick={() => voiceMode ? toggleVoiceMode() : listening ? stopListening() : startListening()} title={voiceMode ? "Désactiver le mode vocal" : listening ? "Arrêter le micro" : "Dicter un message"}>
                  {listening ? <MicOff size={17}/> : <Mic size={17}/>}
                </button>
                <button type="button" className={`voice-mode-button ${voiceMode ? "active" : ""}`} onClick={toggleVoiceMode} aria-pressed={voiceMode}>
                  <AudioLines size={14}/>{voiceMode ? "Mode vocal actif" : "Conversation vocale"}
                </button>
                <span>{listening ? speechStatus : "Entrée pour envoyer · Maj + Entrée pour une nouvelle ligne"}</span>
              </div>
              <button type="submit" className="send-button" disabled={!input.trim() || busy} aria-label="Envoyer"><Send size={17}/></button>
            </div>
          </form>
          <div className="disclaimer">BOUBOU MABEL peut faire des erreurs. Vérifiez les informations importantes. <span>{speechConfigured ? "Voix BOUBOU MABEL générée par IA à partir de votre enregistrement." : "Voix provisoire du navigateur en attendant le clonage BOUBOU MABEL."}</span></div>
        </div>
      </section>
    </main>
  );
}


export default function Home() {
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => { setEmail(getSessionEmail()); setReady(true); }, []);
  if (!ready) return null;
  if (!email) return <AuthScreen onDone={setEmail} />;
  return (
    <>
      <Chat />
      <button
        type="button"
        onClick={() => { void signOut().then(() => setEmail(null)); }}
        title={`Connecté : ${email}`}
        style={{ position: "fixed", right: 8, bottom: 8, zIndex: 50, fontSize: 12, padding: "6px 10px", borderRadius: 8, border: "1px solid #2a3a63", background: "#0a1736", color: "#9db4ff", opacity: 0.85 }}
      >
        Déconnexion
      </button>
    </>
  );
}
