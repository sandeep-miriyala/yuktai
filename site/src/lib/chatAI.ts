// Ask YuktAI, the optional writer: Chrome's built-in AI (Gemini Nano, on the
// device) rewrites the docs sections that search found into a short answer.
// Only when Chrome says the model is already there; it never starts a download.
// The sections go in fenced as data (ask-page's prompt), and the model must
// say NOT_IN_PAGE when they don't answer the question. Nothing leaves the device.

import type { Hit } from "@yuktishaalaa/ask-page";
import type { Reply } from "./chat";

// ask-page defines its panel element when loaded, so it is loaded only in the browser, when needed
const askPage = () => import("@yuktishaalaa/ask-page");

export const AI_NAME = "Chrome built-in AI";

/** Whether the on-device model is ready in this browser. */
export async function aiReady(): Promise<boolean> {
  try {
    if (typeof window === "undefined" || !("LanguageModel" in window)) return false;
    const { chromePromptProvider } = await askPage();
    return await chromePromptProvider.available("en");
  } catch {
    return false;
  }
}

/** The model's answer from the reply's sections, streamed; null when it can't or says the docs don't answer it. */
export async function aiAnswer(question: string, r: Reply, onText: (text: string) => void, signal?: AbortSignal): Promise<string | null> {
  if (r.kind === "none" || !r.excerpts.length) return null;
  const { NOT_IN_PAGE, buildMessages, chromePromptProvider } = await askPage();
  // buildMessages only reads passage.ref and passage.text
  const hits = r.excerpts.map((e) => ({ passage: { ref: e.ref, text: e.text } })) as unknown as Hit[];
  const messages = buildMessages(question, hits, "en", "short");
  messages[0].content = messages[0].content.replace("about one web page", "about the YuktAI docs");
  let text = "";
  try {
    for await (const part of chromePromptProvider.stream(messages, "en", signal)) {
      text += part;
      if (!text.trim().toUpperCase().startsWith(NOT_IN_PAGE.slice(0, Math.min(text.trim().length, NOT_IN_PAGE.length)))) onText(text);
    }
  } catch {
    return null;
  }
  const t = text.trim();
  if (!t || t.replace(/[.\s]+$/, "").toUpperCase().startsWith(NOT_IN_PAGE)) return null;
  return t;
}
