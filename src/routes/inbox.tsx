import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PinLogin } from "@/components/leads/PinLogin";
import { Inbox } from "@/components/leads/Inbox";
import { isUnlocked, lock } from "@/lib/leads/pin";

export const Route = createFileRoute("/inbox")({
  head: () => ({
    meta: [
      { title: "Lead Inbox — LeadFlow" },
      { name: "description", content: "Private lead inbox for the LeadFlow team." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Lead Inbox — LeadFlow" },
      { property: "og:description", content: "Private lead inbox for the LeadFlow team." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InboxPage,
});

function InboxPage() {
  const [state, setState] = useState<"checking" | "locked" | "open">("checking");
  useEffect(() => setState(isUnlocked() ? "open" : "locked"), []);
  if (state === "checking") return <div className="min-h-screen bg-secondary/40" />;
  if (state === "locked") return <PinLogin onUnlock={() => setState("open")} />;
  return <Inbox onLock={() => { lock(); setState("locked"); }} />;
}
