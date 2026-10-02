import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { createThread } from "@/lib/vanessa";

export const Route = createFileRoute("/chat/")({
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
