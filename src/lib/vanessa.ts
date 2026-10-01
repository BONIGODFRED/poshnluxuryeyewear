import { supabase } from "@/integrations/supabase/client";
import type { UIMessage } from "ai";

const VISITOR_KEY = "vanessa_visitor_token";

export function getVisitorToken(): string {
  if (typeof window === "undefined") return "";
  let token = window.localStorage.getItem(VISITOR_KEY);
  if (!token) {
    token = crypto.randomUUID();
    window.localStorage.setItem(VISITOR_KEY, token);
  }
  return token;
}

export interface ChatThread {
  id: string;
  title: string;
  updated_at: string;
}

export async function listThreads(): Promise<ChatThread[]> {
  const { data, error } = await supabase
    .from("chat_threads")
    .select("id, title, updated_at")
    .eq("visitor_token", getVisitorToken())
    .order("updated_at", { ascending: false });
  if (error) {
    console.error("Failed to load conversations", error);
    return [];
  }
  return data ?? [];
}

export async function createThread(): Promise<ChatThread | null> {
  const { data, error } = await supabase
    .from("chat_threads")
    .insert({ visitor_token: getVisitorToken() })
    .select("id, title, updated_at")
    .single();
  if (error) {
    console.error("Failed to create conversation", error);
    return null;
  }
  return data;
}

export async function deleteThread(threadId: string): Promise<void> {
  const { error } = await supabase
    .from("chat_threads")
    .delete()
    .eq("id", threadId)
    .eq("visitor_token", getVisitorToken());
  if (error) console.error("Failed to delete conversation", error);
}

export async function loadThreadMessages(threadId: string): Promise<UIMessage[]> {
  const { data, error } = await supabase
    .from("chat_messages")
    .select("id, role, content, created_at")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("Failed to load messages", error);
    return [];
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    role: row.role as UIMessage["role"],
    parts: [{ type: "text" as const, text: row.content }],
  }));
}
