import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"

export const chatFullMessage = "Пора обменяться номерами. База маленькая: в чате хранится не больше 30 сообщений."

export type DirectMessage = { id: string; authorId: string; body: string; createdAt: string }

export type DirectThread = { id: string; peerId: string; peerName: string }

const pair = (left: string, right: string) => (left < right ? { low: left, high: right } : { low: right, high: left })

const fullError = (message: string) => /chat_full/i.test(message)

const tableMissing = (message: string) => /direct_|schema cache|does not exist|PGRST205|42P01/i.test(message)

const chatError = (error: { message: string }) =>
  tableMissing(error.message)
    ? fail("not_configured", "Личные чаты ещё не включены в базе. Нужен короткий SQL владельца.")
    : fromSupabaseError(error)

export const listDirectThreads = async (me: string): Promise<Result<DirectThread[]>> => {
  if (!supabase) return ok([])
  const { data, error } = await supabase.from("direct_threads").select("id, low_id, high_id").order("created_at", { ascending: false })
  if (error) return chatError(error)
  const rows = (data ?? []) as Array<{ id: string; low_id: string; high_id: string }>
  const peers = rows.map((row) => ({ id: row.id, peerId: row.low_id === me ? row.high_id : row.low_id }))
  const names = new Map<string, string>()
  if (peers.length > 0) {
    const { data: people } = await supabase.from("public_profiles").select("id, display_name").in("id", peers.map((item) => item.peerId))
    for (const person of people ?? []) names.set(person.id as string, (person.display_name as string) || "Сосед")
  }
  return ok(peers.map((item) => ({ id: item.id, peerId: item.peerId, peerName: names.get(item.peerId) || "Сосед" })))
}

export const openDirectThread = async (me: string, peerId: string): Promise<Result<string>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  if (me === peerId) return fail("validation", "Себе писать не нужно.")
  const ids = pair(me, peerId)
  const existing = await supabase.from("direct_threads").select("id").eq("low_id", ids.low).eq("high_id", ids.high).maybeSingle()
  if (existing.error) return chatError(existing.error)
  if (existing.data?.id) return ok(existing.data.id as string)
  const created = await supabase.from("direct_threads").insert({ low_id: ids.low, high_id: ids.high }).select("id").single()
  if (created.error) {
    const again = await supabase.from("direct_threads").select("id").eq("low_id", ids.low).eq("high_id", ids.high).maybeSingle()
    if (again.data?.id) return ok(again.data.id as string)
    return chatError(created.error)
  }
  return ok(created.data.id as string)
}

export const listDirectMessages = async (threadId: string): Promise<Result<DirectMessage[]>> => {
  if (!supabase) return ok([])
  const { data, error } = await supabase
    .from("direct_messages")
    .select("id, author_id, body, created_at")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true })
    .limit(30)
  if (error) return chatError(error)
  return ok(
    (data ?? []).map((row) => ({
      id: row.id as string,
      authorId: row.author_id as string,
      body: row.body as string,
      createdAt: row.created_at as string
    }))
  )
}

export const sendDirectMessage = async (threadId: string, authorId: string, body: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const text = body.trim()
  if (!text) return fail("validation", "Напишите сообщение.")
  if (text.length > 500) return fail("validation", "Сообщение короче: до 500 знаков.")
  const existing = await listDirectMessages(threadId)
  if (existing.ok && existing.data.length >= 30) return fail("validation", chatFullMessage)
  const { error } = await supabase.from("direct_messages").insert({ thread_id: threadId, author_id: authorId, body: text })
  if (error) {
    if (fullError(error.message)) return fail("validation", chatFullMessage)
    return chatError(error)
  }
  return ok(null)
}
