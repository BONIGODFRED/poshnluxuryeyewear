import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { convertToModelMessages, type UIMessage } from "ai";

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
- Keep answers short, warm and helpful. Never invent prices, products or policies.`;

function getSupabase() {
  return createClient(
    import.meta.env["VITE_SUPABASE_URL"] as string,
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string,
    { auth: { persistSession: false } },
  );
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

        const supabase = getSupabase();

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

        const modelMessages = await convertToModelMessages(messages);
        const call = createResponsesCall(
          request,
          {
            baseURL: "https://ai.gateway.lovable.dev/v1",
            apiKey,
            model: "openai/gpt-6-astra",
            system: VANESSA_SYSTEM,
          },
          modelMessages,
        );

        return call.response(async ({ responseMessage }) => {
          const text = messageText(responseMessage).trim();
          if (!text) return;
          const { error } = await getSupabase()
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
