import type { UIMessage } from "ai";
import { createThreadFn, deleteThreadFn, listThreadsFn, loadMessagesFn } from "./vanessa.functions";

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
  try {
    return await listThreadsFn({ data: { visitorToken: getVisitorToken() } });
  } catch (error) {
    console.error("Failed to load conversations", error);
    return [];
  }
}

export async function createThread(): Promise<ChatThread | null> {
  try {
    return await createThreadFn({ data: { visitorToken: getVisitorToken() } });
  } catch (error) {
    console.error("Failed to create conversation", error);
    return null;
  }
}

export async function deleteThread(threadId: string): Promise<void> {
  try {
    await deleteThreadFn({ data: { visitorToken: getVisitorToken(), threadId } });
  } catch (error) {
    console.error("Failed to delete conversation", error);
  }
}

export async function loadThreadMessages(threadId: string): Promise<UIMessage[]> {
  try {
    const rows = await loadMessagesFn({ data: { visitorToken: getVisitorToken(), threadId } });
    return rows.map((row) => ({
      id: row.id,
      role: row.role as UIMessage["role"],
      parts: [{ type: "text" as const, text: row.content }],
    }));
  } catch (error) {
    console.error("Failed to load messages", error);
    return [];
  }
}
