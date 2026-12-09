import type { ChatItem } from "../domain/models"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"
import { validateChatMessage } from "../lib/validators"

export const listChat = async (): Promise<Result<ChatItem[]>> => {
  if (!supabase) return ok([])
  const { data, error } = await supabase
    .from("chat_feed")
    .select("id, author_id, message, created_at, author_name, avatar_url")
    .order("created_at", { ascending: true })
    .limit(200)
  if (error) return fromSupabaseError(error)
  return ok(
    (data ?? []).map((row) => ({
      id: row.id as string,
      authorId: row.author_id as string,
      message: row.message as string,
      createdAt: row.created_at as string,
      authorName: row.author_name as string,
      avatarUrl: (row.avatar_url as string | null) ?? null
    }))
  )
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
