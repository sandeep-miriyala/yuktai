// ─────────────────────────────────────────────────────────────────────────────
// Indian numbers, Indian time, hydration-safe values.
//
//   toIndianDigits("12:05", "te")   → "౧౨:౦౫"     digits in the visitor's script
//   fromIndianDigits("౧౨")          → "12"         any Indian digits back to 0-9
//   istParts(new Date())            → { year, month, day, hours, minutes, weekday, … } in India,
//                                      the same on a UTC server (Vercel) and in any browser
//   istDateKey(), istTime()          → "2026-12-08", "3:35 PM"
//   useMounted()                     → false on the server and in the first render, then true:
//                                      show the clock, random picks or saved settings only after it
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import type { UiLanguage } from "./uiLanguage";

/** The code point of "0" in each script (English keeps 0-9). */
const ZERO: Record<UiLanguage, number> = {
  en: 0x30,
  te: 0x0c66, // ౦
  hi: 0x0966, // ० (Devanagari)
  ta: 0x0be6, // ௦
  kn: 0x0ce6, // ೦
  ml: 0x0d66, // ൦
  bn: 0x09e6, // ০
};

/** Writes 0-9 in the script of an Indian language. Other characters stay as they are. */
export function toIndianDigits(value: string | number, lang: UiLanguage): string {
  const zero = ZERO[lang] ?? 0x30;
  return String(value).replace(/[0-9]/g, (d) => String.fromCharCode(zero + Number(d)));
}

/** Turns digits of any Indian script back into 0-9, so "౧౨" and "१२" can be read as 12. */
export function fromIndianDigits(value: string): string {
  return value.replace(/[०-९০-৯௦-௯౦-౯೦-೯൦-൯]/g, (ch) => {
    const cp = ch.charCodeAt(0);
    const zero = Object.values(ZERO).find((z) => z !== 0x30 && cp >= z && cp <= z + 9)!;
    return String(cp - zero);
  });
}

export const IST = "Asia/Kolkata";

export type IstParts = { year: number; month: number; day: number; hours: number; minutes: number; seconds: number; weekday: number };

/**
 * The date and time in India for any moment, whatever the computer's own time zone.
 * month is 1-12, weekday 0 (Sunday) to 6. Servers usually run in UTC: use this, not getDate().
 */
export function istParts(date: Date = new Date()): IstParts {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: IST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? "0";
  const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hours: Number(get("hour")),
    minutes: Number(get("minute")),
    seconds: Number(get("second")),
    weekday: WEEK.indexOf(get("weekday")),
  };
}

/** "2026-12-08": today's date in India, for keys and file names. */
export function istDateKey(date: Date = new Date()): string {
  const p = istParts(date);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** "3:35 PM" (or 24-hour with h24), in India's time. */
export function istTime(date: Date = new Date(), { h24 = false } = {}): string {
  const p = istParts(date);
  const mm = String(p.minutes).padStart(2, "0");
  if (h24) return `${String(p.hours).padStart(2, "0")}:${mm}`;
  return `${p.hours % 12 || 12}:${mm} ${p.hours < 12 ? "AM" : "PM"}`;
}

/**
 * false on the server and in the first browser render, true right after.
 * Values that differ between server and browser (time, Math.random, localStorage, cached lists)
 * cause React hydration errors (#418, #425); render them only when this is true.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
