import type { AppNotification, NotificationPrefs } from "../domain/models"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"

const emptyPrefs: NotificationPrefs = {
  newEvents: true,
  rsvp: true,
  eventChanges: true,
  chat: false,
  listings: false
}

export const listNotifications = async (): Promise<Result<AppNotification[]>> => {
  if (!supabase) return ok([])
  const { data, error } = await supabase
    .from("notifications")
    .select("id, title, message, type, related_event_id, related_listing_id, is_read, created_at")
    .order("created_at", { ascending: false })
    .limit(100)
  if (error) return fromSupabaseError(error)
  return ok(
    (data ?? []).map((row) => ({
      id: row.id as string,
      title: row.title as string,
      message: row.message as string,
      type: row.type as string,
      relatedEventId: (row.related_event_id as string | null) ?? null,
      relatedListingId: (row.related_listing_id as string | null) ?? null,
      isRead: Boolean(row.is_read),
      createdAt: row.created_at as string
    }))
  )
}

export const markNotificationRead = async (id: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("notifications").update({ is_read: true }).eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const markAllRead = async (): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("notifications").update({ is_read: true }).eq("is_read", false)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const loadPrefs = async (profileId: string): Promise<Result<NotificationPrefs>> => {
  if (!supabase) return ok(emptyPrefs)
  const { data, error } = await supabase
    .from("notification_preferences")
    .select("new_events, rsvp, event_changes, chat, listings")
    .eq("user_id", profileId)
    .maybeSingle()
  if (error) return fromSupabaseError(error)
  if (!data) return ok(emptyPrefs)
  return ok({
    newEvents: Boolean(data.new_events),
    rsvp: Boolean(data.rsvp),
    eventChanges: Boolean(data.event_changes),
    chat: Boolean(data.chat),
    listings: Boolean(data.listings)
  })
}

export const savePrefs = async (profileId: string, prefs: NotificationPrefs): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("notification_preferences").upsert(
    {
      user_id: profileId,
      new_events: prefs.newEvents,
      rsvp: prefs.rsvp,
      event_changes: prefs.eventChanges,
      chat: prefs.chat,
      listings: prefs.listings
    },
    { onConflict: "user_id" }
  )
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const subscribeToNotifications = (onChange: () => void) => {
  if (!supabase) return () => undefined
  const client = supabase
  const channel = client
    .channel("notifications-bell")
    .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => onChange())
    .subscribe()
  return () => {
    void client.removeChannel(channel)
  }
}
