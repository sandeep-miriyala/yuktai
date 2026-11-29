// chat: Ask YuktAI, the docs as a conversation. The chat itself is src/components/chat/YuktaiChat.tsx.
import type { Metadata } from "next";
import YuktaiChat from "@/components/chat/YuktaiChat";
import "@/styles/chat.css";

export const metadata: Metadata = {
  title: "Ask YuktAI",
  description: "Ask questions about YuktAI and get answers from this site's own docs, with the code and the page each answer came from. Runs in your browser; your chats stay on your device.",
};

export default function ChatPage() {
  return (
    <div className="wrap chat-wrap">
      <YuktaiChat />
    </div>
  );
}
