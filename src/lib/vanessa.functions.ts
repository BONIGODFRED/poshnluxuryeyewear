import { createServerFn } from "@tanstack/react-start";

const tokenRe = /^[0-9a-fA-F-]{36}$/;
function tok(v: unknown): string {
  if (typeof v !== "string" || !tokenRe.test(v)) throw new Error("Invalid visitor");
  return v;
}

export const listThreadsFn = createServerFn({ method: "POST" })
  .inputValidator((d: { visitorToken: string }) => ({ visitorToken: tok(d?.visitorToken) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("chat_threads")
      .select("id, title, updated_at")
      .eq("visitor_token", data.visitorToken)
      .order("updated_at", { ascending: false });
    if (error) throw new Error("Could not load conversations");
    return rows ?? [];
  });

export const createThreadFn = createServerFn({ method: "POST" })
  .inputValidator((d: { visitorToken: string }) => ({ visitorToken: tok(d?.visitorToken) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("chat_threads")
      .insert({ visitor_token: data.visitorToken })
      .select("id, title, updated_at")
      .single();
    if (error) throw new Error("Could not create conversation");
    return row;
  });

export const deleteThreadFn = createServerFn({ method: "POST" })
  .inputValidator((d: { visitorToken: string; threadId: string }) => ({
    visitorToken: tok(d?.visitorToken),
    threadId: tok(d?.threadId),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("chat_threads")
      .delete()
      .eq("id", data.threadId)
      .eq("visitor_token", data.visitorToken);
    return { ok: true };
  });

export const loadMessagesFn = createServerFn({ method: "POST" })
  .inputValidator((d: { visitorToken: string; threadId: string }) => ({
    visitorToken: tok(d?.visitorToken),
    threadId: tok(d?.threadId),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: thread } = await supabaseAdmin
      .from("chat_threads")
      .select("id")
      .eq("id", data.threadId)
      .eq("visitor_token", data.visitorToken)
      .maybeSingle();
    if (!thread) return [];
    const { data: rows } = await supabaseAdmin
      .from("chat_messages")
      .select("id, role, content, created_at")
      .eq("thread_id", data.threadId)
      .order("created_at", { ascending: true });
    return rows ?? [];
  });
