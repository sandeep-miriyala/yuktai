// Ask YuktAI's memory: the conversations, kept only in this browser
// (localStorage). Nothing is sent anywhere; "Clear all" removes everything.
// Storage can be missing or full (private windows, blocked site data): then
// the chat still works, it just doesn't remember.

import type { Reply } from "./chat";

export type Turn = {
  q: string; reply: Reply; ai?: string; at: number;
  /** The question's language (absent: English). */
  lang?: string;
  /** The question in English, as the browser translated it for the search. */
  qEn?: string;
  /** The answer (or the AI's answer) in the question's language. */
  textT?: string; aiT?: string;
  /** The browser couldn't translate this language: searched as typed, answered in English. */
  noTranslate?: boolean;
};
export type Conversation = { id: string; title: string; at: number; turns: Turn[] };

const KEY = "yuktai-ask-chats-v1";
const MAX_CHATS = 30;
const MAX_TURNS = 40;

export function loadChats(): Conversation[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as Conversation[]) : [];
    return Array.isArray(list) ? list.filter((c) => c && typeof c.id === "string" && Array.isArray(c.turns)) : [];
  } catch {
    return [];
  }
}

/** Newest first, trimmed. Returns false when the browser would not store it. */
export function saveChats(chats: Conversation[]): boolean {
  const kept = [...chats]
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_CHATS)
    .map((c) => ({ ...c, turns: c.turns.slice(-MAX_TURNS) }));
  try {
    if (kept.length) localStorage.setItem(KEY, JSON.stringify(kept));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

/** Now, in ms (for the chats' times). */
export const stamp = (): number => Date.now();

export const newId = (): string => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
