import { inspectAudio, inspectImage } from "../lib/images"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"

const publicUrl = (bucket: string, path: string) => {
  if (!supabase) return ""
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}

export const uploadImage = async (
  bucket: "avatars" | "covers" | "listings" | "photos" | "village",
  file: File
): Promise<Result<string>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const checked = await inspectImage(file)
  if (!checked.ok) return checked
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) return fail("unauthenticated", messages.needAuth)
  const folder = bucket === "village" ? "schema" : userData.user.id
  const path = `${folder}/${crypto.randomUUID()}.${checked.data.extension}`
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: checked.data.mime,
    upsert: false
  })
  if (error) return fromSupabaseError(error)
  const url = publicUrl(bucket, path)
  if (!url.startsWith("https://")) return fail("error", "Ссылка на файл получилась небезопасной. Он не прикреплён.")
  return ok(url)
}

export const uploadMusic = async (file: File): Promise<Result<string>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const checked = await inspectAudio(file)
  if (!checked.ok) return checked
  const path = `tracks/${crypto.randomUUID()}.${checked.data.extension}`
  const { error } = await supabase.storage.from("music").upload(path, file, {
    contentType: checked.data.mime,
    upsert: false
  })
  if (error) return fromSupabaseError(error)
  const url = publicUrl("music", path)
  if (!url.startsWith("https://")) return fail("error", "Ссылка на трек получилась небезопасной. Он не включён.")
  return ok(url)
}
