// Ask YuktAI in Indian languages.
//
//   Voice:     the browser listens in the language you pick (hi-IN, te-IN, ta-IN…).
//   Question:  the browser's own translator (Chrome's Translator API, on the
//              device) turns it into English, because the docs are in English.
//   Answer:    the same translator turns the answer into your language. Code,
//              page names and links stay as they are; the English is one tap away.
// Where the browser has no translator for that language, the question is
// searched as typed and the answer stays in English, and the reply says so.

export type ChatLang = { code: string; name: string; english: string; speech: string };

/** English and the Indian languages browsers can listen to, by number of speakers. */
export const CHAT_LANGS: ChatLang[] = [
  { code: "en", name: "English", english: "English", speech: "en-IN" },
  { code: "hi", name: "हिन्दी", english: "Hindi", speech: "hi-IN" },
  { code: "bn", name: "বাংলা", english: "Bengali", speech: "bn-IN" },
  { code: "mr", name: "मराठी", english: "Marathi", speech: "mr-IN" },
  { code: "te", name: "తెలుగు", english: "Telugu", speech: "te-IN" },
  { code: "ta", name: "தமிழ்", english: "Tamil", speech: "ta-IN" },
  { code: "gu", name: "ગુજરાતી", english: "Gujarati", speech: "gu-IN" },
  { code: "ur", name: "اردو", english: "Urdu", speech: "ur-IN" },
  { code: "kn", name: "ಕನ್ನಡ", english: "Kannada", speech: "kn-IN" },
  { code: "or", name: "ଓଡ଼ିଆ", english: "Odia", speech: "or-IN" },
  { code: "ml", name: "മലയാളം", english: "Malayalam", speech: "ml-IN" },
  { code: "pa", name: "ਪੰਜਾਬੀ", english: "Punjabi", speech: "pa-IN" },
  { code: "as", name: "অসমীয়া", english: "Assamese", speech: "as-IN" },
];

export const langOf = (code: string): ChatLang => CHAT_LANGS.find((l) => l.code === code) ?? CHAT_LANGS[0];

// Unicode blocks → the most likely language when the picked one is English
const SCRIPTS: [RegExp, string][] = [
  [/[ऀ-ॿ]/, "hi"],
  [/[ঀ-৿]/, "bn"],
  [/[਀-੿]/, "pa"],
  [/[઀-૿]/, "gu"],
  [/[଀-୿]/, "or"],
  [/[஀-௿]/, "ta"],
  [/[ఀ-౿]/, "te"],
  [/[ಀ-೿]/, "kn"],
  [/[ഀ-ൿ]/, "ml"],
  [/[؀-ۿ]/, "ur"],
];

/**
 * The language a question is in: the picked one, unless it is written in
 * another script (a Telugu question with English picked is Telugu; Devanagari
 * with Marathi picked stays Marathi).
 */
export function questionLang(text: string, picked: string): string {
  const found = SCRIPTS.find(([re]) => re.test(text));
  // no Indian script: plain English letters are English, whatever is picked
  if (!found) return /[^\x00-\x7F]/.test(text) ? picked : "en";
  const [re, guess] = found;
  // the picked language uses the same script (Hindi/Marathi, Bengali/Assamese): keep it
  const pickedRe = SCRIPTS.find(([, c]) => c === picked)?.[0];
  if (pickedRe && pickedRe.source === re.source) return picked;
  if (picked === "mr" && guess === "hi") return "mr";
  if (picked === "as" && guess === "bn") return "as";
  return guess;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const g = globalThis as any;

function within<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(fallback), ms);
    p.then((v) => (clearTimeout(t), resolve(v)), () => (clearTimeout(t), resolve(fallback)));
  });
}

const translators = new Map<string, Promise<any | null>>();

/** Whether this browser can translate between the two, now or after a small download. */
export async function canTranslate(from: string, to: string): Promise<boolean> {
  if (from === to) return true;
  try {
    if (!g.Translator?.availability) return false;
    const s = String(await within(Promise.resolve(g.Translator.availability({ sourceLanguage: from, targetLanguage: to })), 2000, "unavailable"));
    return s === "available" || s === "downloadable" || s === "downloading";
  } catch {
    return false;
  }
}

/**
 * Text in `from` → text in `to`, with the browser's on-device translator.
 * A language pack the browser offers is fetched the first time (onStatus says so).
 * null when the browser can't.
 */
export async function translateText(text: string, from: string, to: string, onStatus?: (s: string) => void): Promise<string | null> {
  if (!text.trim()) return text;
  if (from === to) return text;
  const key = `${from}>${to}`;
  try {
    if (!g.Translator?.availability) return null;
    let make = translators.get(key);
    if (!make) {
      make = (async () => {
        const status = String(await within(Promise.resolve(g.Translator.availability({ sourceLanguage: from, targetLanguage: to })), 2000, "unavailable"));
        if (status === "unavailable") return null;
        if (status !== "available") onStatus?.(`Getting the ${langOf(from === "en" ? to : from).english} translator for this browser (first time only)…`);
        return within(Promise.resolve(g.Translator.create({ sourceLanguage: from, targetLanguage: to })), 60000, null);
      })();
      translators.set(key, make);
    }
    const t = await make;
    if (!t) {
      translators.delete(key);
      return null;
    }
    const out = await within(Promise.resolve(t.translate(text)).then(String), 20000, null);
    return out && out.trim() ? out : null;
  } catch {
    translators.delete(key);
    return null;
  }
}
