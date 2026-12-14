import type { EventCard, EventDraft, EventPhoto, EventStatus, RosterEntry, RsvpStatus } from "../domain/models"
import { forgetGuestRsvp, guestRsvpToken, rememberGuestPhone, rememberGuestRsvp, visitorIp } from "../lib/guestEvents"
import { readPrice } from "../lib/price"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"
import { firstError, validateEventDraft } from "../lib/validators"

const cardColumns =
  "id, author_id, author_name, author_street_label, title, description, category, street_id, street_name, street_lat, street_lng, location_text, event_date, event_time, date_is_confirmed, capacity, price, cover_url, status, created_at, updated_at, going_count, interested_count, contact_phone"

const ownColumns =
  "id, author_id, author_display_name, author_street_label, title, description, category, street_id, location_text, event_date, event_time, date_is_confirmed, capacity, price, cover_url, place_lat, place_lng, status, created_at, updated_at, contact_phone"

type CardRow = {
  id: string
  author_id: string
  author_name: string
  author_street_label: string
  title: string
  description: string
  category: string | null
  street_id: string | null
  street_name: string | null
  street_lat: number | null
  street_lng: number | null
  location_text: string
  event_date: string | null
  event_time: string | null
  date_is_confirmed: boolean
  capacity: number | null
  price?: number | string | null
  cover_url: string | null
  accent?: string | null
  status: EventStatus
  created_at: string
  updated_at: string
  going_count: number
  interested_count: number
  contact_phone?: string | null
}

const mapCard = (row: CardRow, note: string | null = null): EventCard => ({
  id: row.id,
  authorId: row.author_id,
  authorName: row.author_name,
  authorStreetLabel: row.author_street_label,
  title: row.title,
  description: row.description,
  category: row.category,
  streetId: row.street_id,
  streetName: row.street_name,
  streetLat: row.street_lat,
  streetLng: row.street_lng,
  locationText: row.location_text,
  eventDate: row.event_date,
  eventTime: row.event_time,
  dateIsConfirmed: row.date_is_confirmed,
  capacity: row.capacity,
  price: readPrice(row.price),
  coverUrl: row.cover_url,
  accent: row.accent || "plaster",
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  goingCount: row.going_count,
  interestedCount: row.interested_count,
  moderationNote: note,
  contactPhone: row.contact_phone?.trim() ?? ""
})

const mapOwn = (row: {
  id: string
  author_id: string
  author_display_name: string
  author_street_label: string
  title: string
  description: string
  category: string | null
  street_id: string | null
  location_text: string
  event_date: string | null
  event_time: string | null
  date_is_confirmed: boolean
  capacity: number | null
  price?: number | string | null
  cover_url: string | null
  accent?: string | null
  place_lat: number | null
  place_lng: number | null
  status: EventStatus
  created_at: string
  updated_at: string
  contact_phone?: string | null
}): EventCard =>
  mapCard({
    ...row,
    author_name: row.author_display_name,
    street_name: null,
    street_lat: row.place_lat,
    street_lng: row.place_lng,
    going_count: 0,
    interested_count: 0
  })

const feedColumns = ownColumns

const columnMissing = (error: { message?: string } | null, column: string) =>
  Boolean(error && new RegExp(`\\b${column}\\b`, "i").test(error.message ?? ""))

const withoutColumn = (columns: string, column: string) =>
  columns
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== column)
    .join(", ")

const selectEvents = async (
  run: (columns: string) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>
) => {
  let columns = `${feedColumns}, accent`
  let result = await run(columns)
  for (const name of ["price", "accent", "contact_phone"]) {
    if (!columnMissing(result.error, name)) continue
    columns = withoutColumn(columns, name)
    result = await run(columns)
  }
  return result
}

const withoutMissingColumns = <T extends Record<string, unknown>>(body: T, error: { message?: string } | null) => {
  const next = { ...body }
  for (const name of ["price", "accent", "contact_phone"] as const) {
    if (columnMissing(error, name)) delete next[name]
  }
  return next
}

const asOwn = (row: unknown) => mapOwn(row as Parameters<typeof mapOwn>[0])

const sweepElapsed = async () => {
  if (!supabase) return
  await supabase.rpc("complete_elapsed_events")
}

export const listPublicEvents = async (): Promise<Result<EventCard[]>> => {
  if (!supabase) return ok([])
  const client = supabase
  const { data, error } = await selectEvents((columns) =>
    client
      .from("events")
      .select(columns)
      .in("status", ["pending", "published", "completed"])
      .order("event_date", { ascending: true, nullsFirst: false })
      .limit(200)
  )
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map(asOwn))
}

export const listEventsByIds = async (ids: string[]): Promise<Result<EventCard[]>> => {
  if (!supabase || ids.length === 0) return ok([])
  const client = supabase
  const { data, error } = await selectEvents((columns) => client.from("events").select(columns).in("id", ids))
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map(asOwn))
}

export const listShownEvents = async (authorId?: string | null): Promise<Result<EventCard[]>> => {
  await sweepElapsed()
  const [published, mine] = await Promise.all([listPublicEvents(), authorId ? listMyEvents(authorId) : Promise.resolve(null)])
  if (!published.ok) return published
  if (!mine) return published
  if (!mine.ok) return mine
  const byId = new Map<string, EventCard>()
  published.data.forEach((event) => byId.set(event.id, event))
  mine.data.forEach((event) => {
    if (event.status === "rejected" || event.status === "cancelled") return
    const existing = byId.get(event.id)
    if (!existing) {
      byId.set(event.id, event)
      return
    }
    byId.set(event.id, {
      ...existing,
      streetLat: existing.streetLat ?? event.streetLat,
      streetLng: existing.streetLng ?? event.streetLng,
      price: existing.price ?? event.price
    })
  })
  return ok([...byId.values()])
}

export const listMyEvents = async (authorId: string): Promise<Result<EventCard[]>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const client = supabase
  const { data, error } = await selectEvents((columns) =>
    client.from("events").select(columns).eq("author_id", authorId).order("created_at", { ascending: false })
  )
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map(asOwn))
}

export const listEventsByStatus = async (status: EventStatus): Promise<Result<EventCard[]>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const client = supabase
  const { data, error } = await selectEvents((columns) =>
    client.from("events").select(columns).eq("status", status).order("created_at", { ascending: false }).limit(200)
  )
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map(asOwn))
}

export const getEvent = async (id: string): Promise<Result<EventCard | null>> => {
  if (!supabase) return ok(null)
  await sweepElapsed()
  let columns = cardColumns
  let cardResult = await supabase.from("event_cards").select(columns).eq("id", id).maybeSingle()
  for (const name of ["price", "contact_phone"]) {
    if (!cardResult.error || !columnMissing(cardResult.error, name)) continue
    columns = withoutColumn(columns, name)
    cardResult = await supabase.from("event_cards").select(columns).eq("id", id).maybeSingle()
  }
  if (cardResult.error) return fromSupabaseError(cardResult.error)
  if (cardResult.data) {
    const card = mapCard(cardResult.data as unknown as CardRow)
    const tone = await supabase.from("events").select("accent").eq("id", id).maybeSingle()
    const accent = tone.error ? "" : String((tone.data as { accent?: string } | null)?.accent ?? "")
    if (accent) card.accent = accent
    return ok(card)
  }

  let ownColumnsForRead = ownColumns
  let own = await supabase.from("events").select(ownColumnsForRead).eq("id", id).maybeSingle()
  for (const name of ["price", "contact_phone"]) {
    if (!own.error || !columnMissing(own.error, name)) continue
    ownColumnsForRead = withoutColumn(ownColumnsForRead, name)
    own = await supabase.from("events").select(ownColumnsForRead).eq("id", id).maybeSingle()
  }
  if (own.error) return fromSupabaseError(own.error)
  if (!own.data) return ok(null)
  const note = await supabase.rpc("my_moderation_note", { target: id })
  const card = mapOwn(own.data as unknown as Parameters<typeof mapOwn>[0])
  card.moderationNote = (note.data as string | null) ?? null
  return ok(card)
}

const payloadFromDraft = (draft: EventDraft, authorId: string, coverUrl: string | null) => ({
  author_id: authorId,
  author_display_name: draft.authorName.trim(),
  author_street_label: draft.authorStreet.trim(),
  title: draft.title.trim(),
  description: draft.description.trim(),
  category: draft.category || null,
  street_id: draft.streetId || null,
  location_text: draft.locationText.trim(),
  event_date: draft.eventDate || null,
  event_time: draft.eventTime || null,
  date_is_confirmed: Boolean(draft.eventDate),
  capacity: draft.capacity.trim() ? Number(draft.capacity) : null,
  price: readPrice(draft.price),
  cover_url: coverUrl,
  place_lat: draft.placeLat,
  place_lng: draft.placeLng,
  accent: draft.accent || "plaster",
  contact_phone: draft.contactPhone.trim() || null
})

export const createEvent = async (
  draft: EventDraft,
  authorId: string | null,
  coverUrl: string | null
): Promise<Result<{ id: string; status: EventStatus }>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const message = firstError(validateEventDraft(draft, !authorId))
  if (message) return fail("validation", message)
  const row = {
    ...payloadFromDraft(draft, authorId ?? "", coverUrl),
    author_id: authorId,
    author_display_name: draft.authorName.trim() || "Сосед",
    author_street_label: draft.authorStreet.trim() || "посёлок",
    status: "published" as const
  }
  let body: Record<string, unknown> = row
  let inserted = await supabase.from("events").insert(body).select("id, status").single()
  for (let attempt = 0; attempt < 2 && inserted.error; attempt += 1) {
    if (columnMissing(inserted.error, "price") && draft.price.trim()) {
      return fail("validation", "Стоимость не записалась, событие не опубликовано.")
    }
    if (!["accent", "price", "contact_phone"].some((name) => columnMissing(inserted.error, name))) break
    body = withoutMissingColumns(body, inserted.error)
    inserted = await supabase.from("events").insert(body).select("id, status").single()
  }
  if (inserted.error && String(inserted.error.message).includes("moderation_required")) {
    inserted = await supabase.from("events").insert({ ...body, status: "pending" }).select("id, status").single()
  }
  const { data, error } = inserted
  if (error || !data) return fromSupabaseError(error ?? { message: "empty" })
  return ok({
    id: data.id as string,
    status: data.status as EventStatus,
    phoneSaved: !draft.contactPhone.trim() || Boolean(body.contact_phone)
  })
}

export const updateEvent = async (
  id: string,
  draft: EventDraft,
  authorId: string,
  coverUrl: string | null
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const message = firstError(validateEventDraft(draft))
  if (message) return fail("validation", message)
  let patch: Record<string, unknown> = payloadFromDraft(draft, authorId, coverUrl)
  let { error } = await supabase.from("events").update(patch).eq("id", id)
  for (let attempt = 0; attempt < 2 && error; attempt += 1) {
    if (columnMissing(error, "price") && draft.price.trim()) {
      return fail("validation", "Стоимость не записалась, изменения не сохранены.")
    }
    if (!["accent", "price", "contact_phone"].some((name) => columnMissing(error, name))) break
    patch = withoutMissingColumns(patch, error)
    const retry = await supabase.from("events").update(patch).eq("id", id)
    error = retry.error
  }
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const setEventStatus = async (
  id: string,
  status: EventStatus,
  moderationNote?: string
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const patch: { status: EventStatus; moderation_note?: string | null } = { status }
  if (moderationNote !== undefined) patch.moderation_note = moderationNote
  const { error } = await supabase.from("events").update(patch).eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

const missingRpc = (error: { message?: string; code?: string } | null) =>
  Boolean(
    error &&
      (error.code === "PGRST202" ||
        error.code === "unknown_function" ||
        /schema cache|could not find the function|unknown_function|не найдена/i.test(`${error.code ?? ""} ${error.message ?? ""}`))
  )

export type GuestAccess = "claimed" | "match" | "deny" | "unavailable"

export const guestEventAccess = async (id: string): Promise<GuestAccess> => {
  if (!supabase) return "unavailable"
  const seen = await visitorIp()
  const rpc = await supabase.rpc("guest_event_access", { target: id, seen_ip: seen || null })
  if (rpc.error) return missingRpc(rpc.error) ? "unavailable" : "deny"
  if (rpc.data === "claimed" || rpc.data === "match" || rpc.data === "deny") return rpc.data
  return "deny"
}

export const deleteGuestEvent = async (id: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const seen = await visitorIp()
  const rpc = await supabase.rpc("delete_guest_event", { target: id, seen_ip: seen || null })
  if (rpc.error) {
    if (!missingRpc(rpc.error)) return fromSupabaseError(rpc.error)
    const fallback = await supabase.from("events").delete().eq("id", id).select("id")
    if (fallback.error) return fromSupabaseError(fallback.error)
    if (!fallback.data?.length) return fail("forbidden", "Событие не удалилось.")
  } else if (rpc.data !== true) {
    return fail("forbidden", "Событие не удалилось.")
  }
  await supabase.from("favorites").delete().eq("target_type", "event").eq("target_id", id)
  return ok(null)
}

export const deleteEvent = async (id: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { data, error } = await supabase.from("events").delete().eq("id", id).select("id")
  if (error) return fromSupabaseError(error)
  if (!data?.length) return fail("forbidden", "Событие не удалилось.")
  await supabase.from("favorites").delete().eq("target_type", "event").eq("target_id", id)
  return ok(null)
}

export const respondToEvent = async (
  eventId: string,
  profileId: string,
  response: RsvpStatus
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("event_participants").upsert(
    { event_id: eventId, user_id: profileId, response_status: response },
    { onConflict: "event_id,user_id" }
  )
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const myResponse = async (eventId: string, profileId: string): Promise<Result<RsvpStatus | null>> => {
  if (!supabase) return ok(null)
  const { data, error } = await supabase
    .from("event_participants")
    .select("response_status")
    .eq("event_id", eventId)
    .eq("user_id", profileId)
    .maybeSingle()
  if (error) return fromSupabaseError(error)
  return ok((data?.response_status as RsvpStatus | undefined) ?? null)
}

export const cancelResponse = async (eventId: string, profileId: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("event_participants").delete().eq("event_id", eventId).eq("user_id", profileId)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

const callablePhone = (phone: string) => {
  const phoneText = phone.trim()
  const digits = phoneText.replace(/\D/g, "")
  if (phoneText.length < 5 || phoneText.length > 32 || digits.length < 10) return ""
  return phoneText
}

export const rsvpAsGuest = async (eventId: string, phone: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const phoneText = callablePhone(phone)
  if (!phoneText) return fail("validation", "Напишите номер, по которому можно перезвонить.")
  const token = guestRsvpToken()
  if (!token) return fail("validation", "Запись не сохранилась.")
  const seen = await visitorIp()
  const phoneNotAccepted = (error: { message?: string; code?: string } | null) =>
    Boolean(error && (missingRpc(error) || error.code === "unknown_argument" || /нет аргумента|unknown argument/i.test(`${error.code ?? ""} ${error.message ?? ""}`)))
  const withPhone = await supabase.rpc("guest_event_rsvp", {
    target: eventId,
    guest_token: token,
    seen_ip: seen || null,
    guest_phone: phoneText
  })
  let signupId = ""
  if (!withPhone.error && withPhone.data) {
    signupId = String(withPhone.data)
  } else if (phoneNotAccepted(withPhone.error)) {
    const plain = await supabase.rpc("guest_event_rsvp", {
      target: eventId,
      guest_token: token,
      seen_ip: seen || null
    })
    if (plain.error || !plain.data) return fail("error", "Запись не сохранилась.")
    signupId = String(plain.data)
  } else {
    return fail("error", "Запись не сохранилась.")
  }
  rememberGuestRsvp(eventId)
  rememberGuestPhone(eventId, phoneText, signupId)
  return ok(null)
}

export const cancelGuestRsvp = async (eventId: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const token = guestRsvpToken()
  const seen = await visitorIp()
  await supabase.rpc("guest_cancel_rsvp", { target: eventId, guest_token: token, seen_ip: seen || null })
  forgetGuestRsvp(eventId)
  return ok(null)
}

export const loadRoster = async (eventId: string): Promise<Result<RosterEntry[]>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { data, error } = await supabase.rpc("event_roster", { target: eventId })
  if (error) return fromSupabaseError(error)
  const rows = (data ?? []) as Array<{
    participant_id: string
    user_id?: string
    display_name: string
    phone?: string | null
    response_status: RsvpStatus
    signed_at: string
  }>
  return ok(
    rows
      .filter((row) => row.response_status === "going")
      .map((row) => ({
        participantId: row.participant_id,
        userId: row.user_id ?? "",
        displayName: row.display_name,
        phone: row.phone?.trim() ?? "",
        responseStatus: row.response_status,
        signedAt: row.signed_at
      }))
  )
}

export const listEventPhotos = async (eventId: string): Promise<Result<EventPhoto[]>> => {
  if (!supabase) return ok([])
  const { data, error } = await supabase
    .from("event_photos")
    .select("id, event_id, author_id, image_url, caption, created_at")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false })
  if (error) return fromSupabaseError(error)
  return ok(
    (data ?? []).map((row) => ({
      id: row.id as string,
      eventId: row.event_id as string,
      authorId: (row.author_id as string | null) ?? "",
      imageUrl: row.image_url as string,
      caption: (row.caption as string) ?? "",
      createdAt: row.created_at as string
    }))
  )
}

const photoStoragePath = (imageUrl: string) => {
  const marker = "/object/public/photos/"
  const index = imageUrl.indexOf(marker)
  if (index < 0) return ""
  const path = imageUrl.slice(index + marker.length).split("?")[0] ?? ""
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}

export const deleteEventPhoto = async (photoId: string, imageUrl: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("event_photos").delete().eq("id", photoId)
  if (error) return fromSupabaseError(error)
  const path = photoStoragePath(imageUrl)
  if (path) await supabase.storage.from("photos").remove([path])
  return ok(null)
}

export const addEventPhoto = async (
  eventId: string,
  authorId: string,
  imageUrl: string,
  caption: string
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("event_photos").insert({
    event_id: eventId,
    author_id: authorId,
    image_url: imageUrl,
    caption: caption.trim()
  })
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const subscribeToEvents = (onChange: () => void) => {
  if (!supabase) return () => undefined
  const client = supabase
  const channel = client
    .channel("events-feed")
    .on("postgres_changes", { event: "*", schema: "public", table: "events" }, () => onChange())
    .subscribe()
  return () => {
    void client.removeChannel(channel)
  }
}
