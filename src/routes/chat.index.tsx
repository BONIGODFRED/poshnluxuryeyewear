import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { createThread } from "@/lib/vanessa";

export const Route = createFileRoute("/chat/")({
  head: () => ({ meta: [
    { title: "Chat with Vanessa — Poshnluxury Eyewear" },
    { name: "description", content: "Start a conversation with Vanessa about Poshnluxury frames and orders." },
    { property: "og:title", content: "Chat with Vanessa — Poshnluxury Eyewear" },
    { property: "og:description", content: "Get help choosing frames and placing your Poshnluxury order." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ChatIndex,
});

function ChatIndex() {
  const navigate = useNavigate();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const thread = await createThread();
      if (thread) {
        void navigate({ to: "/chat/$threadId", params: { threadId: thread.id }, replace: true });
      }
    })();
  }, [navigate]);

  return (
    <div className="flex min-h-svh items-center justify-center bg-background">
      <p className="text-sm text-muted-foreground">Starting a chat with Vanessa…</p>
    </div>
  );
}
