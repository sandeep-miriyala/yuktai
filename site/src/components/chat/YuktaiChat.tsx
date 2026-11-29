"use client";

// Ask YuktAI: the docs as a conversation. Left: your chats, kept in this browser.
// Right: questions and answers, from this site's docs only, with their sources.

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { reply, sourceHref, titleFor, type Reply } from "@/lib/chat";
import { AI_NAME, aiAnswer, aiReady } from "@/lib/chatAI";
import { loadChats, newId, saveChats, stamp, type Conversation, type Turn } from "@/lib/chatStore";
import type { Indexed } from "@/lib/search";
import { loadIndex } from "@/lib/siteIndex";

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
  if (r.kind === "none") {
    return (
      <div className="chat-a chat-none">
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
        <p className="chat-meta">Try other words, or <Link href="/">browse the docs</Link>.</p>
      </div>
    );
  }
  const text = turn.ai ?? r.text;
  return (
    <div className="chat-a">
      {r.kind === "partial" && <p className="chat-note">Some of your words aren&apos;t in the docs. This is the closest match.</p>}
      <p className="chat-text">{text}</p>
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
      <p className="chat-meta">{turn.ai ? `Written by ${AI_NAME} on your device, from these docs only. Check the sources.` : "Quoted from the YuktAI docs."}</p>
    </div>
  );
}

export default function YuktaiChat() {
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

  // Your chats and the last one you had open, from this browser
  useEffect(() => {
    const saved = loadChats();
    // the chats live in this browser only, so they can be read only after the page is on screen
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChats(saved);
    setCurrent(saved[0]?.id ?? null);
    loadIndex().then((ix) => {
      setIndex(ix);
      setStatus(ix.length ? "" : "Couldn't read the docs. Check the connection and reload; after one visit this works offline.");
    }, () => setStatus("Couldn't read the docs. Check the connection and reload."));
    aiReady().then(setAi, () => setAi(false));
    return () => abort.current?.abort();
  }, []);

  const chat = chats.find((c) => c.id === current) ?? null;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [chat?.turns.length, current]);

  const store = useCallback((next: Conversation[]) => {
    setChats(next);
    setRemembers(saveChats(next));
  }, []);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setBusy(true);
    setQ("");
    const ix = index ?? (await loadIndex());
    if (!index) setIndex(ix);
    const r = reply(ix, text);
    const turn: Turn = { q: text, reply: r, at: stamp() };
    const id = chat?.id ?? newId();
    const base = chat ?? { id, title: titleFor(text), at: stamp(), turns: [] };
    let conv: Conversation = { ...base, at: stamp(), turns: [...base.turns, turn] };
    let list = [conv, ...chats.filter((c) => c.id !== id)];
    store(list);
    setCurrent(id);
    setLive(r.kind === "none" ? "Not found in the docs." : "Answer ready.");

    if (ai && r.kind !== "none") {
      setStatus(`${AI_NAME} is writing a shorter answer from these docs…`);
      abort.current = new AbortController();
      const at = conv.turns.length - 1;
      const written = await aiAnswer(text, r, () => {}, abort.current.signal);
      if (written) {
        conv = { ...conv, turns: conv.turns.map((t, i) => (i === at ? { ...t, ai: written } : t)) };
        list = [conv, ...list.filter((c) => c.id !== id)];
        store(list);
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
  function newChat() {
    setCurrent(null);
    setQ("");
    input.current?.focus();
  }
  function remove(id: string) {
    const next = chats.filter((c) => c.id !== id);
    store(next);
    if (current === id) setCurrent(next[0]?.id ?? null);
  }
  function clearAll() {
    store([]);
    setCurrent(null);
    input.current?.focus();
  }

  return (
    <div className="chat-app">
      <aside className="chat-side" aria-labelledby="chat-side-title">
        <button type="button" className="btn chat-new" onClick={newChat}>New chat</button>
        <h2 id="chat-side-title" className="chat-side-title">Your chats</h2>
        {chats.length ? (
          <ul className="chat-list">
            {chats.map((c) => (
              <li key={c.id} className={c.id === current ? "on" : undefined}>
                <button type="button" className="chat-open" onClick={() => setCurrent(c.id)} aria-current={c.id === current ? "true" : undefined}>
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

      <section className="chat-main" aria-labelledby="chat-title">
        <div className="chat-top">
          <h1 id="chat-title">Ask YuktAI</h1>
          <nav className="chat-mode" aria-label="How to explore YuktAI">
            <Link href="/chat/" aria-current="page">Ask</Link>
            <Link href="/">Docs</Link>
          </nav>
        </div>

        <details className="chat-limits" open={!chat}>
          <summary>What I can and can&apos;t do</summary>
          <ul>
            <li><strong>I can</strong> answer questions about YuktAI from this site&apos;s own docs, and show the code and the page each answer came from.</li>
            <li><strong>I can&apos;t</strong> answer anything outside YuktAI, guess when the docs don&apos;t say, or remember you on another device.</li>
            <li><strong>I match words</strong>, so try the words the docs use (install, offline, fonts). {ai ? `${AI_NAME} on your device then writes a shorter answer.` : "In Chrome with built-in AI, answers are also rewritten more simply, on your device."}</li>
            <li><strong>Your privacy:</strong> questions and chats stay in this browser. Clear them any time.</li>
          </ul>
        </details>

        <div className="chat-log" role="log" aria-label="Conversation" aria-live="off">
          {chat?.turns.length ? (
            chat.turns.map((t, i) => (
              <div className="chat-turn" key={`${t.at}${i}`}>
                <p className="chat-q"><span className="sr-only">You asked: </span>{t.q}</p>
                <Answer turn={t} n={i + 1} />
              </div>
            ))
          ) : (
            <div className="chat-empty">
              <p>Ask anything about YuktAI. For example:</p>
              <div className="chat-starters">
                {STARTERS.map((s) => (
                  <button key={s} type="button" className="chat-starter" onClick={() => void ask(s)} disabled={busy}>{s}</button>
                ))}
              </div>
            </div>
          )}
          <div ref={end} className="chat-end" />
        </div>

        <p className="sr-only" role="status" aria-live="polite">{live}</p>

        <form className="chat-form" onSubmit={submit}>
          <label htmlFor="chat-q" className="sr-only">Your question about YuktAI</label>
          <textarea
            id="chat-q" ref={input} rows={2} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={keys}
            placeholder="Ask about YuktAI: install, offline, Telugu fonts…" maxLength={500} aria-describedby="chat-status"
          />
          <button type="submit" className="btn primary" disabled={busy || !q.trim()}>{busy ? "Answering…" : "Ask"}</button>
        </form>
        <p id="chat-status" className="chat-status">
          {status || (index ? `Reads ${new Set(index.map((s) => s.page)).size} pages of the docs in your browser. Enter to ask, Shift + Enter for a new line.` : "")}
        </p>
      </section>
    </div>
  );
}
