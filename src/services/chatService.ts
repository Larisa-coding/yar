import type { ChatItem } from "../domain/models"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"
import { validateChatMessage } from "../lib/validators"

type ChatRow = {
  id: string
  author_id: string
  message: string
  created_at: string
  author_name: string
  avatar_url: string | null
}

const mapChat = (row: ChatRow): ChatItem => ({
  id: row.id,
  authorId: row.author_id,
  message: row.message,
  createdAt: row.created_at,
  authorName: row.author_name,
  avatarUrl: row.avatar_url
})

const likeNeedle = (raw: string) => {
  const trimmed = raw.trim().slice(0, 80)
  return `%${trimmed.replace(/[\\%_]/g, (char) => `\\${char}`)}%`
}

export const listChat = async (): Promise<Result<ChatItem[]>> => {
  if (!supabase) return ok([])
  const { data, error } = await supabase
    .from("chat_feed")
    .select("id, author_id, message, created_at, author_name, avatar_url")
    .order("created_at", { ascending: true })
    .limit(200)
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map((row) => mapChat(row as ChatRow)))
}

export const searchChat = async (query: string): Promise<Result<ChatItem[]>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const needle = query.trim()
  if (!needle) return ok([])
  const { data, error } = await supabase
    .from("chat_feed")
    .select("id, author_id, message, created_at, author_name, avatar_url")
    .ilike("message", likeNeedle(needle))
    .order("created_at", { ascending: true })
    .limit(200)
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map((row) => mapChat(row as ChatRow)))
}

export const sendChat = async (authorId: string, text: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const problem = validateChatMessage(text)
  if (problem) return fail("validation", problem)
  const { error } = await supabase.from("chat_messages").insert({
    author_id: authorId,
    message: text.trim(),
    status: "visible"
  })
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const deleteOwnMessage = async (id: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("chat_messages").update({ status: "deleted" }).eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const moderateMessage = async (
  id: string,
  status: "hidden" | "visible" | "deleted",
  reason: string
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase
    .from("chat_messages")
    .update({ status, hidden_reason: reason.trim() || null })
    .eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const listModerationMessages = async (): Promise<Result<ChatItem[]>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { data, error } = await supabase
    .from("chat_messages")
    .select("id, author_id, message, created_at, status")
    .order("created_at", { ascending: false })
    .limit(100)
  if (error) return fromSupabaseError(error)
  return ok(
    (data ?? []).map((row) => ({
      id: row.id as string,
      authorId: row.author_id as string,
      message: `${row.status as string}: ${row.message as string}`,
      createdAt: row.created_at as string,
      authorName: "",
      avatarUrl: null
    }))
  )
}

export const subscribeToChat = (onChange: (live: boolean) => void) => {
  if (!supabase) return () => undefined
  const client = supabase
  const channel = client
    .channel("chat-room")
    .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, () => onChange(true))
    .subscribe((status) => onChange(status === "SUBSCRIBED"))
  return () => {
    void client.removeChannel(channel)
  }
}
