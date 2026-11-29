"use client";

// Ask YuktAI: the docs as a conversation. Left: your chats, kept in this browser.
// Right: questions and answers, from this site's docs only, with their sources.
// variant "home": the home page in Chat style opens on an empty question box;
// "page": /chat/ opens the last chat you had.

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { MicIcon, StopIcon } from "@yuktishaalaa/yuktai/icons";
import { reply, sourceHref, titleFor, type Reply } from "@/lib/chat";
import { AI_NAME, aiAnswer, aiReady } from "@/lib/chatAI";
import { loadChats, newId, saveChats, stamp, type Conversation, type Turn } from "@/lib/chatStore";
import type { Indexed } from "@/lib/search";
import { loadIndex } from "@/lib/siteIndex";
import { CHAT_LANGS, langOf, questionLang, translateText } from "@/lib/chatLang";
import { useUiText } from "@yuktishaalaa/yuktai/experience";
import { SITE_TEXT } from "@/data/uiText";

const STARTERS = [
  "How do I add YuktAI to a Next.js app?",
  "Does the Ask page send my questions anywhere?",
  "Which Telugu fonts does MiRa have?",
  "How do I make a Shubhalekha invitation?",
  "What does the accessibility widget do?",
];

const when = (t: number) =>
  new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Copy({ text, what }: { text: string; what: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="chat-copy"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }, () => {});
      }}
    >
      {done ? "Copied" : "Copy"}
      <span className="sr-only"> {what}</span>
    </button>
  );
}

function Answer({ turn, n }: { turn: Turn; n: number }) {
  const r: Reply = turn.reply;
  const lang = turn.lang ?? "en";
  const notice = lang !== "en" && turn.noTranslate
    ? <p className="chat-note">This browser can&apos;t translate {langOf(lang).english} on your device, so I searched your words as written and answered in English. English questions work best here.</p>
    : null;
  if (r.kind === "none") {
    return (
      <div className="chat-a chat-none">
        {notice}
        <p><strong>I couldn&apos;t find that in the YuktAI docs.</strong> I only answer from this site&apos;s own pages, so I won&apos;t guess.</p>
        {r.related.length > 0 && (
          <>
            <p>The closest pages:</p>
            <ul className="chat-sources">
              {r.related.map((s) => (
                <li key={`${s.page}${s.id}`}><Link href={sourceHref(s)}>{s.pageTitle}</Link></li>
              ))}
            </ul>
          </>
        )}
        <p className="chat-meta">Try other words, or <Link href="/?style=classic">browse the docs</Link>.</p>
      </div>
    );
  }
  const english = turn.ai ?? r.text;
  const shown = turn.ai ? (turn.aiT ?? turn.ai) : (turn.textT ?? r.text);
  const translated = shown !== english;
  return (
    <div className="chat-a">
      {notice}
      {r.kind === "partial" && <p className="chat-note">Some of your words aren&apos;t in the docs. This is the closest match.</p>}
      <p className="chat-text" lang={translated ? lang : "en"}>{shown}</p>
      {translated && (
        <details className="chat-en">
          <summary>Show in English</summary>
          <p lang="en">{english}</p>
        </details>
      )}
      {r.code && (
        <div className="chat-code">
          <div className="chat-code-head">
            <span>Code from the docs</span>
            <Copy text={r.code} what={`the code in answer ${n}`} />
          </div>
          <pre tabIndex={0}><code>{r.code}</code></pre>
        </div>
      )}
      <p className="chat-src-label">{turn.ai ? "Sources (numbers in the answer)" : "From"}</p>
      <ol className="chat-sources">
        {r.sources.map((s) => (
          <li key={`${s.page}${s.id}${s.heading}`}>
            <Link href={sourceHref(s)}>{s.heading === s.pageTitle ? s.pageTitle : `${s.pageTitle}: ${s.heading}`}</Link>
          </li>
        ))}
      </ol>
      <p className="chat-meta">
        {turn.ai ? `Written by ${AI_NAME} on your device, from these docs only. Check the sources.` : "Quoted from the YuktAI docs."}
        {translated ? ` Translated into ${langOf(lang).english} by your browser, on your device; code and page names stay in English.` : ""}
      </p>
    </div>
  );
}

/* Speak the question: the browser's own speech recognition (Chrome, Edge, Android, Safari). */
type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  start: () => void; stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error?: string }) => void) | null;
};
type RecognitionCtor = new () => Recognition;
function recognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
const VOICE_ERRORS: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it in the browser's site settings, or type your question.",
  "service-not-allowed": "This browser doesn't allow speech here. Please type your question.",
  "no-speech": "I didn't hear anything. Press the microphone and speak again, or type.",
  "audio-capture": "No microphone found. Please type your question.",
  network: "Speech needs an internet connection in this browser. Please type your question.",
  "language-not-supported": "This browser can't listen in this language. Please type, or pick another language.",
};

function useVoice(onText: (t: string) => void, onDone: () => void, onProblem: (message: string) => void, speech: string) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  useEffect(() => {
    queueMicrotask(() => setSupported(recognition() !== null));
    return () => rec.current?.stop();
  }, []);
  const toggle = () => {
    if (listening) { rec.current?.stop(); return; }
    const Ctor = recognition();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = speech;
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(""));
    r.onend = () => { setListening(false); onDone(); };
    r.onerror = (e) => {
      setListening(false);
      if (e?.error !== "aborted") onProblem(VOICE_ERRORS[e?.error ?? ""] ?? "Couldn't hear that. Please try again, or type your question.");
    };
    rec.current = r;
    setListening(true);
    onProblem("");
    try {
      r.start();
    } catch {
      setListening(false);
      onProblem("Couldn't start the microphone. Please type your question.");
    }
  };
  return { supported, listening, toggle };
}

const LANG_KEY = "yuktai-ask-lang";

export default function YuktaiChat({ variant = "page" }: { variant?: "home" | "page" }) {
  const [chats, setChats] = useState<Conversation[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Reading the docs…");
  const [index, setIndex] = useState<Indexed[] | null>(null);
  const [ai, setAi] = useState(false);
  const [remembers, setRemembers] = useState(true);
  const [live, setLive] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const follow = useRef(false); // scroll to the newest answer only after you ask, never on arrival
  const [voiceNote, setVoiceNote] = useState("");
  const { lang: siteLang } = useUiText(SITE_TEXT);
  const [picked, setPicked] = useState<string | null>(null);
  const chatLang = picked ?? (CHAT_LANGS.some((l) => l.code === siteLang) ? siteLang : "en");
  const voice = useVoice(setQ, () => input.current?.focus(), setVoiceNote, langOf(chatLang).speech);
  function pickLang(code: string) {
    setPicked(code);
    try { localStorage.setItem(LANG_KEY, code); } catch { /* not remembered */ }
  }

  // Your chats from this browser. /chat/ reopens the last one; the home page starts fresh.
  useEffect(() => {
    const saved = loadChats();
    // the chats live in this browser only, so they can be read only after the page is on screen
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChats(saved);
    if (variant === "page") setCurrent(saved[0]?.id ?? null);
    try {
      const l = localStorage.getItem(LANG_KEY);
      if (l && CHAT_LANGS.some((x) => x.code === l)) setPicked(l);
    } catch { /* default language */ }
    loadIndex().then((ix) => {
      setIndex(ix);
      setStatus(ix.length ? "" : "Couldn't read the docs. Check the connection and reload; after one visit this works offline.");
    }, () => setStatus("Couldn't read the docs. Check the connection and reload."));
    aiReady().then(setAi, () => setAi(false));
    return () => abort.current?.abort();
  }, [variant]);

  const chat = chats.find((c) => c.id === current) ?? null;
  const empty = !chat?.turns.length;
  const landing = variant === "home" && empty;

  useEffect(() => {
    if (!follow.current) return;
    end.current?.scrollIntoView({ block: "end" });
  }, [chat?.turns.length, current]);

  const store = useCallback((next: Conversation[]) => {
    setChats(next);
    setRemembers(saveChats(next));
  }, []);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    follow.current = true;
    setBusy(true);
    setQ("");
    const ix = index ?? (await loadIndex());
    if (!index) setIndex(ix);

    // the docs are in English: a question in another language is translated first, on the device
    const lang = questionLang(text, chatLang);
    let search = text;
    let qEn: string | undefined;
    if (lang !== "en") {
      setStatus(`Translating your ${langOf(lang).english} question on your device…`);
      const t = await translateText(text, lang, "en", setStatus);
      if (t) { qEn = t; search = t; }
    }
    const r = reply(ix, search);
    const turn: Turn = { q: text, reply: r, at: stamp(), ...(lang !== "en" ? { lang, qEn, noTranslate: !qEn } : {}) };
    const id = chat?.id ?? newId();
    const base = chat ?? { id, title: titleFor(text), at: stamp(), turns: [] };
    let conv: Conversation = { ...base, at: stamp(), turns: [...base.turns, turn] };
    let list = [conv, ...chats.filter((c) => c.id !== id)];
    store(list);
    setCurrent(id);
    setStatus("");
    setLive(r.kind === "none" ? "Not found in the docs." : "Answer ready.");
    const at = conv.turns.length - 1;
    const put = (fields: Partial<Turn>) => {
      conv = { ...conv, turns: conv.turns.map((t, i) => (i === at ? { ...t, ...fields } : t)) };
      list = [conv, ...list.filter((c) => c.id !== id)];
      store(list);
    };

    // the answer in the question's language
    if (qEn && r.kind !== "none") {
      setStatus(`Translating the answer into ${langOf(lang).english}…`);
      const tt = await translateText(r.text, "en", lang);
      if (tt) { put({ textT: tt }); setLive(`Answer in ${langOf(lang).english} ready.`); }
      setStatus("");
    }

    if (ai && r.kind !== "none") {
      setStatus(`${AI_NAME} is writing a shorter answer from these docs…`);
      abort.current = new AbortController();
      const written = await aiAnswer(search, r, () => {}, abort.current.signal);
      if (written) {
        put({ ai: written });
        if (qEn) {
          const wt = await translateText(written, "en", lang);
          if (wt) put({ aiT: wt });
        }
        setLive(`Answer rewritten by ${AI_NAME}.`);
      }
      setStatus("");
    }
    setBusy(false);
    input.current?.focus();
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(q);
  }
  function keys(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void ask(q);
    }
  }
  function open(id: string | null) {
    follow.current = false;
    setCurrent(id);
  }
  function newChat() {
    open(null);
    setQ("");
    input.current?.focus();
  }
  function remove(id: string) {
    const next = chats.filter((c) => c.id !== id);
    store(next);
    if (current === id) open(variant === "page" ? next[0]?.id ?? null : null);
  }
  function clearAll() {
    store([]);
    open(null);
    input.current?.focus();
  }

  const limits = (
    <details className="chat-limits" open={variant === "page" && !chat}>
      <summary>What I can and can&apos;t do</summary>
      <ul>
        <li><strong>I can</strong> answer questions about YuktAI from this site&apos;s own docs, and show the code and the page each answer came from.</li>
        <li><strong>I can&apos;t</strong> answer anything outside YuktAI, guess when the docs don&apos;t say, or remember you on another device.</li>
        <li><strong>I match words</strong>, so try the words the docs use (install, offline, fonts). {ai ? `${AI_NAME} on your device then writes a shorter answer.` : "In Chrome with built-in AI, answers are also rewritten more simply, on your device."}</li>
        <li><strong>Indian languages:</strong> pick yours next to the box, then speak or type in it. Your browser translates the question into English (the docs are in English) and the answer back, on your device. Code and page names stay in English. Where the browser has no translator for your language, answers come in English.</li>
        <li><strong>Your privacy:</strong> questions and chats stay in this browser. Clear them any time. Voice uses your browser&apos;s own speech service.</li>
      </ul>
    </details>
  );

  const starters = (
    <div className="chat-starters">
      {STARTERS.map((s) => (
        <button key={s} type="button" className="chat-starter" onClick={() => void ask(s)} disabled={busy}>{s}</button>
      ))}
    </div>
  );

  const form = (
    <form className={`chat-form${landing ? " chat-form-big" : ""}`} onSubmit={submit}>
      <label htmlFor={`chat-q-${variant}`} className="sr-only">Your question about YuktAI</label>
      <textarea
        id={`chat-q-${variant}`} ref={input} rows={landing ? 3 : 2} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={keys}
        placeholder={voice.listening ? "Listening… speak your question" : "Ask anything about YuktAI: install, offline, Telugu fonts…"}
        maxLength={500} aria-describedby={`chat-status-${variant}`}
      />
      <label htmlFor={`chat-lang-${variant}`} className="sr-only">Language of your question and answer</label>
      <select id={`chat-lang-${variant}`} className="chat-lang" value={chatLang} onChange={(e) => pickLang(e.target.value)}>
        {CHAT_LANGS.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>{l.name}</option>
        ))}
      </select>
      {voice.supported && (
        <button type="button" className={`chat-mic${voice.listening ? " on" : ""}`} onClick={voice.toggle} aria-pressed={voice.listening} aria-label={voice.listening ? "Stop listening" : "Speak your question"}>
          {voice.listening ? <StopIcon size={20} aria-hidden="true" /> : <MicIcon size={20} aria-hidden="true" />}
        </button>
      )}
      <button type="submit" className="btn primary" disabled={busy || !q.trim()}>{busy ? "Answering…" : "Ask"}</button>
    </form>
  );

  const statusLine = (
    <>
    {voiceNote && <p className="chat-voice-note" role="alert">{voiceNote}</p>}
    <p id={`chat-status-${variant}`} className="chat-status">
      {status || (index ? `Reads ${new Set(index.map((s) => s.page)).size} pages of the docs in your browser. Enter to ask, Shift + Enter for a new line.` : "")}
    </p>
    </>
  );

  return (
    <div className={`chat-app${landing ? " chat-landing" : ""}`}>
      {(!landing || chats.length > 0) && (
        <aside className="chat-side" aria-labelledby={`chat-side-title-${variant}`}>
          <button type="button" className="btn chat-new" onClick={newChat}>New chat</button>
          <h2 id={`chat-side-title-${variant}`} className="chat-side-title">Your chats</h2>
          {chats.length ? (
            <ul className="chat-list">
              {chats.map((c) => (
                <li key={c.id} className={c.id === current ? "on" : undefined}>
                  <button type="button" className="chat-open" onClick={() => open(c.id)} aria-current={c.id === current ? "true" : undefined}>
                    <span className="chat-open-title">{c.title}</span>
                    <span className="chat-open-when">{when(c.at)}</span>
                  </button>
                  <button type="button" className="chat-del" onClick={() => remove(c.id)} aria-label={`Delete chat: ${c.title}`}>×</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="chat-side-empty">Your questions will appear here.</p>
          )}
          <p className="chat-side-foot">
            {remembers ? "Saved only in this browser. Nothing is sent anywhere." : "This browser isn't saving chats (private window or blocked storage)."}
          </p>
          {chats.length > 0 && <button type="button" className="chat-clear" onClick={clearAll}>Clear all chats</button>}
        </aside>
      )}

      <section className="chat-main" aria-labelledby={`chat-title-${variant}`}>
        {landing ? (
          <>
            <div className="chat-hello">
              <h1 id={`chat-title-${variant}`}>What do you want to build?</h1>
              <p>Ask anything about YuktAI. Answers come only from these docs, with the code and the page they came from. Or pick from the menu.</p>
            </div>
            {form}
            {statusLine}
            {starters}
            {limits}
          </>
        ) : (
          <>
            <div className="chat-top">
              <h1 id={`chat-title-${variant}`}>Ask YuktAI</h1>
            </div>
            {limits}
            <div className="chat-log" role="log" aria-label="Conversation" aria-live="off">
              {chat?.turns.length ? (
                chat.turns.map((t, i) => (
                  <div className="chat-turn" key={`${t.at}${i}`}>
                    <p className="chat-q" lang={t.lang ?? "en"}><span className="sr-only" lang="en">You asked: </span>{t.q}</p>
                    {t.qEn && <p className="chat-searched" lang="en">Searched in English as: “{t.qEn}”</p>}
                    <Answer turn={t} n={i + 1} />
                  </div>
                ))
              ) : (
                <div className="chat-empty">
                  <p>Ask anything about YuktAI. For example:</p>
                  {starters}
                </div>
              )}
              <div ref={end} className="chat-end" />
            </div>
            {form}
            {statusLine}
          </>
        )}
        <p className="sr-only" role="status" aria-live="polite">{live}</p>
      </section>
    </div>
  );
}
