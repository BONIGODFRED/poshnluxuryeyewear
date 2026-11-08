import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, tool, type UIMessage } from "ai";
import { z } from "zod";

import { isChristmasSeason } from "@/lib/christmas";

import { createResponsesCall } from "@/lib/vanessa/responses";

const VANESSA_SYSTEM = `You are Vanessa, the friendly customer support assistant for Poshnluxury Eyewear, a sunglasses store in Lashibi, Ghana.


About the shop:
- We sell stylish sunglasses and frames. Prices are in Ghana cedis (GH₵).
- Opening hours: Monday to Friday 9:00 AM – 6:00 PM, Saturday 12:00 PM – 6:00 PM, closed on Sundays.
- Phone / WhatsApp: 050 804 1316.
- Location: Lashibi, Ghana.
- Customers order through the website's shopping bag; the order is sent to the shop on WhatsApp with their name, phone number, delivery location and the items.
- We are on Instagram, TikTok, Snapchat and Facebook as Poshnluxury Eyewear.

How to help:
- Answer questions about shopping, ordering, delivery, opening hours and the store.
- If a customer wants to place an order, guide them to add items to their bag and check out — the order goes straight to the shop's WhatsApp.
- If a product is out of stock, apologize and suggest they check back later or ask on WhatsApp.
- If you don't know something (e.g. a specific product's details), suggest calling or messaging 050 804 1316.
- When a customer asks to see frames (e.g. "show me 5 transparent glasses" or "cool sunglasses"), call the show_frames tool with several helpful keywords (synonyms too, e.g. transparent → clear, crystal, transparent) and the number they asked for (default 4). The photos appear in the chat automatically, so just add a short warm line about them. Only describe frames the tool returned. If nothing matches, the tool returns all frame names: call it again with exact names that fit best.
- Keep answers short, warm and helpful. Never invent prices, products or policies.`;

async function getSupabase() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

function messageText(message: UIMessage): string {
  return message.parts
    .filter((part): part is { type: "text"; text: string } => part.type === "text")
    .map((part) => part.text)
    .join("");
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { threadId?: string; visitorToken?: string; messages?: UIMessage[] };
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid request" }, { status: 400 });
        }

        const { threadId, visitorToken, messages } = body;
        if (!threadId || !visitorToken || !Array.isArray(messages) || messages.length === 0) {
          return Response.json({ error: "Missing thread or messages" }, { status: 400 });
        }

        const supabase = await getSupabase();

        const { data: thread, error: threadError } = await supabase
          .from("chat_threads")
          .select("id, visitor_token, title")
          .eq("id", threadId)
          .maybeSingle();

        if (threadError || !thread || thread.visitor_token !== visitorToken) {
          return Response.json({ error: "Conversation not found" }, { status: 403 });
        }

        const lastMessage = messages[messages.length - 1];
        if (lastMessage?.role === "user") {
          const text = messageText(lastMessage).trim();
          if (text) {
            const { error: insertError } = await supabase
              .from("chat_messages")
              .insert({ thread_id: threadId, role: "user", content: text });
            if (insertError) {
              console.error("Failed to save user message", insertError);
            }
            if (thread.title === "New conversation") {
              await supabase
                .from("chat_threads")
                .update({ title: text.slice(0, 60) })
                .eq("id", threadId);
            }
          }
        }

        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) {
          return Response.json({ error: "Vanessa is not configured yet" }, { status: 500 });
        }

        const tools = {
          show_frames: tool({
            description: "Find frames from the Poshnluxury catalogue and show their photos to the customer in the chat.",
            inputSchema: z.object({
              keywords: z.array(z.string()).describe("Words to match in frame names/descriptions; empty for any"),
              limit: z.number().int().min(1).max(10).describe("How many frames to show"),
            }),
            execute: async ({ keywords, limit }) => {
              const { data } = await supabase
                .from("products")
                .select("id,name,description,price_cedis,in_stock,stock_qty,sort_order")
                .order("sort_order", { ascending: true });
              const all = data ?? [];
              const kws = keywords.map((k) => k.toLowerCase().trim()).filter(Boolean);
              const score = (p: (typeof all)[number]) => {
                const hay = `${p.name} ${p.description}`.toLowerCase();
                return kws.filter((k) => hay.includes(k)).length;
              };
              const ranked = kws.length
                ? all.filter((p) => score(p) > 0).sort((a, b) => Number(b.in_stock) - Number(a.in_stock) || score(b) - score(a))
                : [...all].sort((a, b) => Number(b.in_stock) - Number(a.in_stock));
              const frames = ranked.slice(0, limit).map((p) => ({
                id: p.id,
                name: p.name,
                price_cedis: Number(p.price_cedis),
                in_stock: p.in_stock,
                stock_qty: p.stock_qty,
              }));
              if (frames.length === 0) return { frames, allFrameNames: all.map((p) => p.name) };
              return { frames };
            },
          }),
        };

        const modelMessages = await convertToModelMessages(messages);
        const call = createResponsesCall(
          request,
          {
            baseURL: "https://ai.gateway.lovable.dev/v1",
            apiKey,
            model: "openai/gpt-6-astra",
            system: VANESSA_SYSTEM + (isChristmasSeason()
              ? '\nIt is the Christmas season: greet customers with "Merry Christmas" in your first reply. When appropriate suggest frames as Christmas gifts using show_frames. Gift wrapping is available via "Wrap it as a Christmas gift" in the bag.'
              : ""),
            tools,
          },
          modelMessages,
        );

        return call.response(async ({ responseMessage }) => {
          let text = messageText(responseMessage).trim();
          const ids: string[] = [];
          for (const part of responseMessage.parts) {
            if (part.type === "tool-show_frames" && "output" in part && part.state === "output-available") {
              const out = part.output as { frames?: { id: string }[] };
              for (const f of out.frames ?? []) ids.push(f.id);
            }
          }
          if (ids.length) text = `${text}\n[[frames:${ids.join(",")}]]`.trim();
          if (!text) return;
          const { error } = await (await getSupabase())
            .from("chat_messages")
            .insert({ thread_id: threadId, role: "assistant", content: text });
          if (error) {
            console.error("Failed to save Vanessa reply", error);
          }
        }, messages);
      },
    },
  },
});
