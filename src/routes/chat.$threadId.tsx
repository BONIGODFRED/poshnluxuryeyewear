import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, MessageCirclePlus, MessagesSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import {
  deleteThread,
  getVisitorToken,
  listThreads,
  loadThreadMessages,
  type ChatThread,
} from "@/lib/vanessa";
import { FrameCards, splitFrames } from "@/components/FrameCards";
import vanessaAvatar from "@/assets/vanessa.png";
import christmasVanessa from "@/assets/vanessa-christmas.png";
import { useChristmasSeason } from "@/components/ChristmasSeason";

export const Route = createFileRoute("/chat/$threadId")({
  head: () => ({ meta: [
    { title: "Your Vanessa Conversation — Poshnluxury Eyewear" },
    { name: "description", content: "Talk with Vanessa about Poshnluxury sunglasses, prices and ordering." },
    { property: "og:title", content: "Your Vanessa Conversation — Poshnluxury Eyewear" },
    { property: "og:description", content: "Personal shopping help from Vanessa at Poshnluxury Eyewear." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ChatThreadPage,
});

function ChatThreadPage() {
  const christmas = useChristmasSeason();
  const { threadId } = Route.useParams();
  const navigate = useNavigate();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [showThreads, setShowThreads] = useState(false);
  const [initialMessages, setInitialMessages] = useState<Awaited<ReturnType<typeof loadThreadMessages>> | null>(null);

  useEffect(() => {
    let cancelled = false;
    setInitialMessages(null);
    void loadThreadMessages(threadId).then((msgs) => {
      if (!cancelled) setInitialMessages(msgs);
    });
    void listThreads().then((list) => {
      if (!cancelled) setThreads(list);
    });
    return () => {
      cancelled = true;
    };
  }, [threadId]);

  const refreshThreads = useCallback(() => {
    void listThreads().then(setThreads);
  }, []);

  if (initialMessages === null) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Opening your conversation…</p>
      </div>
    );
  }

  return (
    <div className="flex h-svh flex-col bg-background">
      <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-3">
        <Link
          to="/"
          aria-label="Back to shop"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <img
          src={christmas ? christmasVanessa : vanessaAvatar}
          alt="Vanessa"
          width={40}
          height={40}
          className="h-10 w-10 rounded-full border border-border bg-white object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">Vanessa</p>
          <p className="text-xs text-muted-foreground">Poshnluxury support assistant</p>
        </div>
        <button
          type="button"
          aria-label="Your conversations"
          onClick={() => setShowThreads((open) => !open)}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground"
        >
          <MessagesSquare className="h-4 w-4" />
        </button>
      </header>

      {showThreads && (
        <div className="border-b border-border bg-card px-4 py-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Your conversations
            </p>
            <Link
              to="/chat"
              className="flex items-center gap-1 text-xs font-medium text-primary"
            >
              <MessageCirclePlus className="h-3.5 w-3.5" /> New chat
            </Link>
          </div>
          <ul className="max-h-48 space-y-1 overflow-y-auto">
            {threads.map((thread) => (
              <li key={thread.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowThreads(false);
                    void navigate({ to: "/chat/$threadId", params: { threadId: thread.id } });
                  }}
                  className={`min-w-0 flex-1 truncate rounded-lg px-3 py-2 text-left text-sm ${
                    thread.id === threadId
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  {thread.title}
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${thread.title}`}
                  onClick={() => {
                    void deleteThread(thread.id).then(() => {
                      refreshThreads();
                      if (thread.id === threadId) void navigate({ to: "/chat" });
                    });
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ChatWindow
        key={threadId}
        threadId={threadId}
        initialMessages={initialMessages}
        onFinish={refreshThreads}
      />
    </div>
  );
}

function ChatWindow({
  threadId,
  initialMessages,
  onFinish,
}: {
  threadId: string;
  initialMessages: Awaited<ReturnType<typeof loadThreadMessages>>;
  onFinish: () => void;
}) {
  const christmas = useChristmasSeason();
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { threadId, visitorToken: getVisitorToken() },
      }),
    [threadId],
  );

  const { messages, sendMessage, status, stop } = useChat({
    id: threadId,
    transport,
    messages: initialMessages,
    onFinish,
    onError: (error) => {
      toast.error("Vanessa couldn't reply just now. Please try again.");
      console.error(error);
    },
  });

  const busy = status === "submitted" || status === "streaming";
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!busy) textareaRef.current?.focus();
  }, [busy, threadId]);

  const handleSubmit = useCallback(
    (message: PromptInputMessage) => {
      const text = message.text.trim();
      if (!text || busy) return;
      void sendMessage({ text });
    },
    [busy, sendMessage],
  );

  return (
    <>
      <Conversation className="flex-1">
        <ConversationContent className="gap-4 px-4 py-4">
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={
                <img
                  src={christmas ? christmasVanessa : vanessaAvatar}
                  alt="Vanessa"
                  width={72}
                  height={72}
                  className="h-18 w-18 rounded-full border border-border bg-white object-cover"
                />
              }
              title="Hi, I'm Vanessa"
              description="Ask me anything about Poshnluxury Eyewear — frames, prices, opening hours, delivery or how to order."
            />
          ) : (
            messages.map((message) => {
              const raw = message.parts
                .filter((part): part is { type: "text"; text: string } => part.type === "text")
                .map((part) => part.text)
                .join("");
              const { text, ids } = splitFrames(raw);
              const liveFrames = message.parts.flatMap((part) =>
                part.type === "tool-show_frames" && part.state === "output-available"
                  ? ((part.output as { frames?: Parameters<typeof FrameCards>[0]["frames"] }).frames ?? [])
                  : [],
              );
              const searching = message.parts.some(
                (part) => part.type === "tool-show_frames" && part.state !== "output-available",
              );
              if (!text && !liveFrames.length && !ids.length && !searching) return null;
              return (
                <Message key={message.id} from={message.role}>
                  <MessageContent>
                    {message.role === "assistant" ? (
                      <>
                        {searching && <Shimmer className="text-sm">Looking through our frames…</Shimmer>}
                        {text && <MessageResponse>{text}</MessageResponse>}
                        {liveFrames.length > 0 ? (
                          <FrameCards frames={liveFrames} />
                        ) : ids.length > 0 ? (
                          <FrameCards ids={ids} />
                        ) : null}
                      </>
                    ) : (
                      <p className="whitespace-pre-wrap">{text}</p>
                    )}
                  </MessageContent>
                </Message>
              );
            })
          )}
          {status === "submitted" && <Shimmer className="text-sm">Vanessa is typing…</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t border-border bg-card px-3 py-2">
        <PromptInput onSubmit={handleSubmit}>
          <PromptInputTextarea
            ref={textareaRef}
            placeholder="Ask Vanessa anything…"
            disabled={busy}
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status} disabled={busy && status !== "streaming"} onStop={stop} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </>
  );
}
