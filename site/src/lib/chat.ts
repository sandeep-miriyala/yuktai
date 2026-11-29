// Ask YuktAI: answers from this site's own docs, and nothing else.
//
// The docs are searched in the browser (src/lib/search.ts). A question is
// answered only when the docs hold it: the best section must contain the
// question's words. Otherwise the reply says so plainly and points to the
// closest pages. The answer is the section's own sentences and code, with the
// page it came from. Chrome's built-in AI, where the browser has it, may then
// rewrite those same sections into a shorter answer (src/lib/chatAI.ts).

import { search, terms, tokenize, type Indexed } from "./search.ts";

export type Source = { page: string; pageTitle: string; heading: string; id: string };

export type Reply = {
  /** answer: the docs hold it. partial: most of the words, not all. none: not in the docs. */
  kind: "answer" | "partial" | "none";
  text: string;
  code?: string;
  sources: Source[];
  /** For "none": the closest pages, if any share a word. */
  related: Source[];
  /** The sections the answer came from, for the on-device model. */
  excerpts: { ref: string; text: string }[];
};

/** Below this share of the question's words in the best section, the docs don't answer it. */
export const MIN_SHARE = 2 / 3;

const MAX_CODE_LINES = 30;

// Words that say little in a question about these docs. "yuktai" is on every page.
const SKIP = new Set([
  "have", "has", "had", "use", "using", "used", "get", "need", "want", "about", "tell", "show", "give", "explain",
  "did", "will", "would", "should", "could", "please", "yuktai", "there", "their", "them", "they", "also",
  "add", "work", "works", "make", "into", "from", "way", "ways", "best", "know", "like", "possible",
]);

/** The question without the words that say little, so search looks for what matters. */
export function focus(question: string): string {
  const words = tokenize(question);
  const kept = words.filter((w) => !SKIP.has(w));
  return (kept.length ? kept : words).join(" ");
}

const src = (s: Indexed): Source => ({ page: s.page, pageTitle: s.pageTitle, heading: s.heading, id: s.id });
const same = (a: Source, b: Source) => a.page === b.page && a.id === b.id && a.heading === b.heading;

function matches(tokens: string[], w: string): boolean {
  return tokens.some((t) => t === w || (w.length >= 3 && t.startsWith(w)));
}

/** Share of the question's words found in a section (heading, title or text). */
export function share(s: Indexed, words: string[]): number {
  if (!words.length) return 0;
  const all = [...s.t, ...s.h, ...s.b];
  return words.filter((w) => matches(all, w)).length / words.length;
}

export function sentences(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?।])\s+/)
    .map((x) => x.trim())
    .filter((x) => x.length > 2);
}

/** The sentences of the best sections that share the most words with the question, in their own order. */
function pickSentences(sections: Indexed[], words: string[], take = 3): string {
  const scored: { s: string; score: number; order: number }[] = [];
  sections.forEach((sec, si) => {
    const titles = new Set([sec.pageTitle, sec.heading].map((x) => x.toLowerCase()));
    sentences(sec.prose ?? sec.text).forEach((s, i) => {
      if (titles.has(s.toLowerCase())) return; // a heading or the page's kicker, not an answer
      const toks = tokenize(s);
      const hit = words.filter((w) => matches(toks, w)).length;
      if (!hit) return;
      scored.push({ s, score: hit / words.length + Math.min(toks.length, 30) / 300 - si * 0.2, order: si * 1000 + i });
    });
  });
  const best = scored.sort((a, b) => b.score - a.score).slice(0, take).sort((a, b) => a.order - b.order);
  const text = best.map((b) => (b.s.length > 360 ? `${b.s.slice(0, 360)}…` : b.s)).join(" ");
  if (text) return text;
  const first = sections[0];
  const fallback = first.prose || first.text;
  return fallback.length > 400 ? `${fallback.slice(0, 400)}…` : fallback;
}

/** The first code block of the best sections that shares a word with the question (or the best section's first). */
function pickCode(sections: Indexed[], words: string[]): string | undefined {
  const blocks = sections.flatMap((s) => s.code ?? []);
  if (!blocks.length) return undefined;
  const best = blocks.find((c) => words.some((w) => matches(tokenize(c), w))) ?? sections[0].code?.[0];
  if (!best) return undefined;
  const lines = best.split("\n");
  return lines.length > MAX_CODE_LINES ? `${lines.slice(0, MAX_CODE_LINES).join("\n")}\n…` : best;
}

/** The reply to one question, from the docs only. */
export function reply(index: Indexed[], question: string): Reply {
  const asked = focus(question);
  const words = terms(asked);
  const empty: Reply = { kind: "none", text: "", sources: [], related: [], excerpts: [] };
  if (!words.length || !index.length) return empty;

  const { hits } = search(index, asked, 8, 2);
  if (!hits.length) return empty;

  // the indexed sections behind the hits, best first
  const found = hits
    .map((h) => index.find((s) => s.page === h.page && s.id === h.id && s.heading === h.heading))
    .filter((s): s is Indexed => !!s);
  const top = found[0];
  const best = share(top, words);
  const kind: Reply["kind"] = best >= 0.999 ? "answer" : best >= MIN_SHARE && words.length >= 3 ? "partial" : "none";

  if (kind === "none") {
    const related: Source[] = [];
    for (const s of found) if (!related.some((r) => r.page === s.page)) related.push(src(s));
    return { ...empty, related: related.slice(0, 3) };
  }

  // the best sections that hold enough of the question
  const used = found.filter((s) => share(s, words) >= Math.min(best, MIN_SHARE)).slice(0, 3);
  const sources: Source[] = [];
  for (const s of used) if (!sources.some((x) => same(x, src(s)))) sources.push(src(s));

  return {
    kind,
    text: pickSentences(used, words),
    code: pickCode(used, words),
    sources,
    related: [],
    excerpts: used.map((s) => ({
      ref: s.heading === s.pageTitle ? s.pageTitle : `${s.pageTitle}: ${s.heading}`,
      text: `${s.prose ?? s.text}${s.code?.length ? `\n\nCode:\n${s.code.join("\n\n")}` : ""}`.slice(0, 1600),
    })),
  };
}

/** A link to a source, under the site's base path. */
export const sourceHref = (s: Source): string => (s.id ? `${s.page}#${s.id}` : s.page);

/** A short title for a conversation: its first question. */
export function titleFor(question: string): string {
  const q = question.trim().replace(/\s+/g, " ");
  return q.length > 60 ? `${q.slice(0, 57)}…` : q;
}
