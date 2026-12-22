import type { ListingCard, ListingDraft, ListingStatus } from "../domain/models"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"
import { firstError, validateListingDraft } from "../lib/validators"

const cardColumns =
  "id, author_id, author_name, street_name, title, description, category, price, image_url, street_id, status, contact_method, expires_at, created_at"

const ownColumns =
  "id, author_id, title, description, category, price, image_url, street_id, street_label, status, contact_method, expires_at, created_at"

type CardRow = {
  id: string
  author_id: string | null
  author_name: string
  street_name: string | null
  title: string
  description: string
  category: string
  price: number | null
  image_url: string | null
  street_id: string | null
  status: ListingStatus
  contact_method: string
  expires_at: string | null
  created_at: string
}

export const listingImages = (value: string | null) =>
  (value ?? "")
    .split(/\s+/)
    .map((item) => item.trim())
    .filter((item) => item.startsWith("https://"))
    .slice(0, 3)

export const packListingImages = (urls: string[]) => {
  const packed = listingImages(urls.join("\n")).join("\n")
  return packed || null
}

const mapCard = (row: CardRow, note: string | null = null): ListingCard => ({
  id: row.id,
  authorId: row.author_id,
  authorName: row.author_name,
  streetName: row.street_name,
  title: row.title,
  description: row.description,
  category: row.category,
  price: row.price,
  imageUrl: row.image_url,
  imageUrls: listingImages(row.image_url),
  streetId: row.street_id,
  status: row.status,
  contactMethod: row.contact_method,
  expiresAt: row.expires_at,
  createdAt: row.created_at,
  moderationNote: note
})

export const refreshListings = async () => {
  if (!supabase) return
  const { error } = await supabase.rpc("refresh_listing_freshness")
  if (error) console.error(error)
}

export const listPublicListings = async (): Promise<Result<ListingCard[]>> => {
  if (!supabase) return ok([])
  await refreshListings()
  const { data, error } = await supabase
    .from("listing_cards")
    .select(cardColumns)
    .order("created_at", { ascending: false })
    .limit(200)
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map((row) => mapCard(row as CardRow)))
}

export const listListingsByIds = async (ids: string[]): Promise<Result<ListingCard[]>> => {
  if (!supabase || ids.length === 0) return ok([])
  const { data, error } = await supabase.from("listing_cards").select(cardColumns).in("id", ids)
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map((row) => mapCard(row as CardRow)))
}

export const listMyListings = async (authorId: string): Promise<Result<ListingCard[]>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { data, error } = await supabase
    .from("listings")
    .select(ownColumns)
    .eq("author_id", authorId)
    .order("created_at", { ascending: false })
  if (error) return fromSupabaseError(error)
  return ok(
    (data ?? []).map((row) =>
      mapCard({
        id: row.id as string,
        author_id: (row.author_id as string | null) ?? null,
        author_name: "",
        street_name: (row.street_label as string) || null,
        title: row.title as string,
        description: row.description as string,
        category: row.category as string,
        price: row.price as number | null,
        image_url: row.image_url as string | null,
        street_id: row.street_id as string | null,
        status: row.status as ListingStatus,
        contact_method: row.contact_method as string,
        expires_at: row.expires_at as string | null,
        created_at: row.created_at as string
      })
    )
  )
}

export const listListingsByStatus = async (status: ListingStatus): Promise<Result<ListingCard[]>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { data, error } = await supabase.from("listings").select(ownColumns).eq("status", status).limit(200)
  if (error) return fromSupabaseError(error)
  return ok(
    (data ?? []).map((row) =>
      mapCard({
        ...(row as unknown as CardRow),
        author_name: "",
        street_name: (row.street_label as string) || null
      })
    )
  )
}

const toPayload = (draft: ListingDraft, authorId: string | null, imageUrl: string | null) => ({
  author_id: authorId,
  title: draft.title.trim(),
  description: draft.description.trim(),
  category: draft.category,
  price: draft.price.trim() ? Number(draft.price.replace(",", ".")) : null,
  street_id: draft.streetId || null,
  street_label: draft.streetLabel.trim(),
  contact_method: draft.contactMethod.trim(),
  image_url: imageUrl
})

export const createListing = async (
  draft: ListingDraft,
  authorId: string | null,
  imageUrl: string | null
): Promise<Result<{ id: string; status: ListingStatus }>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const message = firstError(validateListingDraft(draft))
  if (message) return fail("validation", message)
  const row = { ...toPayload(draft, authorId, imageUrl), status: "published" as const }
  let { data, error } = await supabase.from("listings").insert(row).select("id, status").single()
  if (error && String(error.message).includes("moderation_required")) {
    const retry = await supabase.from("listings").insert({ ...row, status: "pending" }).select("id, status").single()
    data = retry.data
    error = retry.error
  }
  if (error || !data) {
    const text = `${error?.message ?? ""} ${error?.code ?? ""}`
    if (!authorId && /row-level security|permission denied|42501|null value.*author_id|not-null/i.test(text)) {
      return fail("error", "Гостевое объявление база пока не принимает. Объявление не сохранено.")
    }
    return fromSupabaseError(error ?? { message: "empty" })
  }
  return ok({ id: data.id as string, status: data.status as ListingStatus })
}

export const updateListing = async (
  id: string,
  draft: ListingDraft,
  authorId: string | null,
  imageUrl: string | null
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const message = firstError(validateListingDraft(draft))
  if (message) return fail("validation", message)
  const { error } = await supabase.from("listings").update(toPayload(draft, authorId, imageUrl)).eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const setListingStatus = async (
  id: string,
  status: ListingStatus,
  moderationNote?: string
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const patch: { status: ListingStatus; moderation_note?: string } = { status }
  if (moderationNote !== undefined) patch.moderation_note = moderationNote
  const { error } = await supabase.from("listings").update(patch).eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const deleteListing = async (id: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("listings").delete().eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}
