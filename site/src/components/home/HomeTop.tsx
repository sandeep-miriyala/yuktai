"use client";

// The top of the home page: the question box (Chat style) or the usual hero (Classic).
// Everything below it is the same in both, so search engines and browsers see the docs.

import YuktaiChat from "@/components/chat/YuktaiChat";
import Hero from "@/components/home/Hero";
import { useSiteStyle } from "@/lib/siteStyle";

export default function HomeTop() {
  const { style } = useSiteStyle();
  return style === "chat" ? (
    <div className="wrap chat-wrap chat-home"><YuktaiChat variant="home" /></div>
  ) : (
    <div className="wrap"><Hero /></div>
  );
}
