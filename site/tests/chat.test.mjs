// Ask YuktAI (src/lib/chat.ts): answers only from the docs, says so when they don't hold it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { prepare } from "../src/lib/search.ts";
import { reply, share, sourceHref, titleFor } from "../src/lib/chat.ts";

const index = prepare([
  { page: "/nextjs/", pageTitle: "Next.js setup", heading: "Install", id: "install", text: "npm i @yuktishaalaa/yuktai Install the package. Then add YuktAIWrapper to the root layout.", prose: "Install the package. Then add YuktAIWrapper to the root layout.", code: ["npm i @yuktishaalaa/yuktai"] },
  { page: "/mira/", pageTitle: "MiRa: Telugu for every HTML element", heading: "The 22 fonts", id: "fonts", text: "All free under the SIL Open Font License. Ramabhadra, Mandali and NTR are among the Telugu fonts.", prose: "All free under the SIL Open Font License. Ramabhadra, Mandali and NTR are among the Telugu fonts.", code: [] },
  { page: "/ask/", pageTitle: "Ask page (RAG)", heading: "Privacy", id: "privacy", text: "Nothing is sent anywhere. Questions stay on the device.", prose: "Nothing is sent anywhere. Questions stay on the device.", code: [] },
]);

test("answers from the section that holds every word, with its code and source", () => {
  const r = reply(index, "How do I install it in Next.js?");
  assert.equal(r.kind, "answer");
  assert.match(r.text, /Install the package/);
  assert.equal(r.code, "npm i @yuktishaalaa/yuktai");
  assert.deepEqual(r.sources.map(sourceHref), ["/nextjs/#install"]);
  assert.ok(r.excerpts[0].text.includes("Code:"));
});

test("Telugu fonts question finds MiRa", () => {
  const r = reply(index, "Which Telugu fonts are there?");
  assert.equal(r.kind, "answer");
  assert.equal(r.sources[0].page, "/mira/");
  assert.equal(r.code, undefined);
});

test("says it is not in the docs instead of guessing", () => {
  const r = reply(index, "What is the capital of France?");
  assert.equal(r.kind, "none");
  assert.equal(r.text, "");
  assert.deepEqual(r.sources, []);
});

test("not in the docs, but shares a word: points to the closest pages", () => {
  const r = reply(index, "install kubernetes helm chart");
  assert.equal(r.kind, "none");
  assert.deepEqual(r.related.map((s) => s.page), ["/nextjs/"]);
});

test("most of the words: a partial answer, marked as such", () => {
  const r = reply(index, "Telugu fonts license price");
  assert.equal(r.kind, "partial");
  assert.equal(r.sources[0].page, "/mira/");
});

test("empty questions and empty index", () => {
  assert.equal(reply(index, "   ").kind, "none");
  assert.equal(reply([], "install").kind, "none");
  assert.equal(share(index[0], []), 0);
  assert.equal(titleFor("a ".repeat(80)).length <= 60, true);
});

import { CHAT_LANGS, langOf, questionLang } from "../src/lib/chatLang.ts";

test("Indian languages: the question's language from its script and the picked language", () => {
  assert.equal(questionLang("How do I install it?", "te"), "en", "English letters are English");
  assert.equal(questionLang("ఎలా install చేయాలి?", "en"), "te", "Telugu script with English picked");
  assert.equal(questionLang("कैसे इंस्टॉल करें?", "mr"), "mr", "Devanagari with Marathi picked stays Marathi");
  assert.equal(questionLang("कैसे इंस्टॉल करें?", "en"), "hi");
  assert.equal(questionLang("কীভাবে ইনস্টল করব?", "as"), "as", "Bengali script with Assamese picked");
  assert.equal(questionLang("எப்படி நிறுவுவது?", "te"), "ta", "Tamil script beats a wrong pick");
  assert.equal(CHAT_LANGS.length, 13);
  assert.ok(CHAT_LANGS.every((l) => l.speech.endsWith("-IN")));
  assert.equal(langOf("xx").code, "en");
});
