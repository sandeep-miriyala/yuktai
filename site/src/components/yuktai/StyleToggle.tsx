"use client";

// Chat | Classic in the header. Chat: the home page opens on a question box.
// Classic: the usual docs home. From any other page, either choice goes home.

import { usePathname, useRouter } from "next/navigation";
import { ChatIcon, GridIcon } from "@yuktishaalaa/yuktai/icons";
import { useSiteStyle, type SiteStyle } from "@/lib/siteStyle";

const OPTIONS: { id: SiteStyle; label: string; Icon: typeof ChatIcon }[] = [
  { id: "chat", label: "Chat", Icon: ChatIcon },
  { id: "classic", label: "Classic", Icon: GridIcon },
];

export default function StyleToggle() {
  const { style, setStyle } = useSiteStyle();
  const path = usePathname();
  const router = useRouter();
  const home = path === "/";
  // on another page neither is "current": both take you to the home page in that style
  const pick = (id: SiteStyle) => {
    setStyle(id);
    if (!home) router.push("/");
    else window.scrollTo({ top: 0 });
  };
  return (
    <div className="style-toggle" role="group" aria-label="Home page style">
      {OPTIONS.map(({ id, label, Icon }) => (
        <button key={id} type="button" aria-pressed={home && style === id} onClick={() => pick(id)}>
          <Icon size={16} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
