import type { User } from "@supabase/supabase-js"
import type { Profile, ProfilePrivate, PublicNeighbor } from "../domain/models"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"
import { splitCommaList, validateProfileDraft } from "../lib/validators"

const profileColumns =
  "id, auth_user_id, display_name, avatar_url, street_id, about, occupation, skills, interests, services, free_time, how_helpful, contact_methods, open_to_chat, show_on_map, show_street, show_avatar, show_about, show_services, show_name, show_contacts, approximate_map_lat, approximate_map_lng, role, status, profile_published, consent_personal_data, onboarding_completed, trusted_publisher, chat_muted_until, created_at"

type ProfileRow = {
  id: string
  auth_user_id: string
  display_name: string
  avatar_url: string | null
  street_id: string | null
  about: string
  occupation: string
  skills: string[] | null
  interests: string[] | null
  services: string
  free_time: string
  how_helpful: string
  contact_methods: string
  open_to_chat: boolean
  show_on_map: boolean
  show_street: boolean
  show_avatar: boolean
  show_about: boolean
  show_services: boolean
  show_name: boolean
  show_contacts: boolean
  approximate_map_lat: number | null
  approximate_map_lng: number | null
  role: Profile["role"]
  status: Profile["status"]
  profile_published: boolean
  consent_personal_data: boolean
  onboarding_completed: boolean
  trusted_publisher: boolean
  chat_muted_until: string | null
  created_at: string
}

export const mapProfile = (row: ProfileRow): Profile => ({
  id: row.id,
  authUserId: row.auth_user_id,
  displayName: row.display_name,
  avatarUrl: row.avatar_url,
  streetId: row.street_id,
  about: row.about,
  occupation: row.occupation,
  skills: row.skills ?? [],
  interests: row.interests ?? [],
  services: row.services,
  freeTime: row.free_time,
  howHelpful: row.how_helpful,
  contactMethods: row.contact_methods,
  openToChat: row.open_to_chat,
  showOnMap: row.show_on_map,
  showStreet: row.show_street,
  showAvatar: row.show_avatar,
  showAbout: row.show_about,
  showServices: row.show_services,
  showName: row.show_name,
  showContacts: row.show_contacts,
  approximateMapLat: row.approximate_map_lat,
  approximateMapLng: row.approximate_map_lng,
  role: row.role,
  status: row.status,
  profilePublished: row.profile_published,
  consentPersonalData: row.consent_personal_data,
  onboardingCompleted: row.onboarding_completed,
  trustedPublisher: row.trusted_publisher,
  chatMutedUntil: row.chat_muted_until,
  createdAt: row.created_at
})

export type ProfileDraft = {
  displayName: string
  about: string
  occupation: string
  skills: string
  interests: string
  services: string
  freeTime: string
  howHelpful: string
  contactMethods: string
  openToChat: boolean
  showOnMap: boolean
  showStreet: boolean
  showAvatar: boolean
  showAbout: boolean
  showServices: boolean
  showName: boolean
  showContacts: boolean
  streetId: string
  approximateMapLat: number | null
  approximateMapLng: number | null
  profilePublished: boolean
  consentPersonalData: boolean
  onboardingCompleted: boolean
  houseNumber: string
  phone: string
  avatarUrl: string | null
}

const displayNameFromUser = (user: User) => {
  const meta = user.user_metadata ?? {}
  const candidates = [meta.display_name, meta.full_name, meta.name]
  for (const value of candidates) {
    if (typeof value === "string" && value.trim()) return value.trim().slice(0, 80)
  }
  return "Сосед"
}

export const createMyProfile = async (user: User): Promise<Result<Profile | null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const inserted = await supabase.from("profiles").insert({
    auth_user_id: user.id,
    display_name: displayNameFromUser(user)
  })
  if (inserted.error && inserted.error.code !== "23505") return fromSupabaseError(inserted.error)
  const loaded = await loadMyProfile(user.id)
  if (!loaded.ok) return loaded
  if (!loaded.data) return fail("error", "Карточка не появилась. Сохранение не начато.")
  const hidden = await supabase.from("profile_private").insert({ profile_id: loaded.data.id })
  if (hidden.error && hidden.error.code !== "23505") return fromSupabaseError(hidden.error)
  return loaded
}

export const loadMyProfile = async (authUserId: string): Promise<Result<Profile | null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { data, error } = await supabase
    .from("profiles")
    .select(profileColumns)
    .eq("auth_user_id", authUserId)
    .maybeSingle()
  if (error) return fromSupabaseError(error)
  return ok(data ? mapProfile(data as ProfileRow) : null)
}

export const loadMyPrivate = async (profileId: string): Promise<Result<ProfilePrivate>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { data, error } = await supabase
    .from("profile_private")
    .select("house_number, phone, phone_verified")
    .eq("profile_id", profileId)
    .maybeSingle()
  if (error) return fromSupabaseError(error)
  return ok({
    houseNumber: data?.house_number ?? "",
    phone: data?.phone ?? "",
    phoneVerified: Boolean(data?.phone_verified)
  })
}

export const saveMyProfile = async (profileId: string, draft: ProfileDraft): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const about = draft.about.trim()
  // «О себе» раньше копировалось в occupation, а у occupation лимит 160 знаков.
  const occupationRaw = draft.occupation.trim()
  const occupation = occupationRaw.length > 160 || occupationRaw === about ? "" : occupationRaw
  const errors = validateProfileDraft({
    displayName: draft.displayName,
    about,
    phone: draft.phone,
    houseNumber: draft.houseNumber,
    profilePublished: draft.profilePublished,
    consentPersonalData: draft.consentPersonalData,
    showOnMap: draft.showOnMap,
    hasMapPoint: draft.approximateMapLat !== null && draft.approximateMapLng !== null
  })
  const message = Object.values(errors)[0]
  if (message) return fail("validation", message)

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: draft.displayName.trim(),
      about,
      occupation,
      skills: splitCommaList(draft.skills),
      interests: splitCommaList(draft.interests),
      services: draft.services.trim(),
      free_time: draft.freeTime.trim(),
      how_helpful: draft.howHelpful.trim(),
      contact_methods: draft.contactMethods.trim(),
      open_to_chat: draft.openToChat,
      show_on_map: draft.showOnMap,
      show_street: draft.showStreet,
      show_avatar: draft.showAvatar,
      show_about: draft.showAbout,
      show_services: draft.showServices,
      show_name: draft.showName,
      show_contacts: draft.showContacts,
      street_id: draft.streetId || null,
      approximate_map_lat: draft.approximateMapLat,
      approximate_map_lng: draft.approximateMapLng,
      profile_published: draft.profilePublished,
      consent_personal_data: draft.consentPersonalData,
      onboarding_completed: draft.onboardingCompleted,
      avatar_url: draft.avatarUrl
    })
    .eq("id", profileId)
  if (error) return fromSupabaseError(error)

  const { error: privateError } = await supabase.from("profile_private").upsert(
    {
      profile_id: profileId,
      house_number: draft.houseNumber.trim() || null,
      phone: draft.phone.trim() || null
    },
    { onConflict: "profile_id" }
  )
  if (privateError) return fromSupabaseError(privateError)
  return ok(null)
}

const neighborColumns =
  "id, display_name, avatar_url, street_id, street_name, about, occupation, skills, interests, services, free_time, how_helpful, contact_methods, open_to_chat, approximate_map_lat, approximate_map_lng, search_text"

const mapNeighbor = (row: Record<string, unknown>): PublicNeighbor => ({
  id: row.id as string,
  displayName: (row.display_name as string) || "Сосед",
  avatarUrl: (row.avatar_url as string | null) ?? null,
  streetId: (row.street_id as string | null) ?? null,
  streetName: (row.street_name as string | null) ?? null,
  about: (row.about as string) ?? "",
  occupation: (row.occupation as string) ?? "",
  skills: (row.skills as string[] | null) ?? [],
  interests: (row.interests as string[] | null) ?? [],
  services: (row.services as string) ?? "",
  freeTime: (row.free_time as string) ?? "",
  howHelpful: (row.how_helpful as string) ?? "",
  contactMethods: (row.contact_methods as string) ?? "",
  openToChat: Boolean(row.open_to_chat),
  approximateMapLat: (row.approximate_map_lat as number | null) ?? null,
  approximateMapLng: (row.approximate_map_lng as number | null) ?? null,
  searchText: (row.search_text as string) ?? ""
})

const missingRpc = (error: { message?: string; code?: string } | null) =>
  Boolean(
    error &&
      (error.code === "PGRST202" ||
        error.code === "unknown_function" ||
        /schema cache|could not find the function|unknown_function|не найдена/i.test(`${error.code ?? ""} ${error.message ?? ""}`))
  )

export const loadNeighbors = async (): Promise<Result<PublicNeighbor[]>> => {
  if (!supabase) return ok([])
  const { data, error } = await supabase.from("public_profiles").select(neighborColumns).limit(500)
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map((row) => mapNeighbor(row as Record<string, unknown>)))
}

export const loadNeighbor = async (id: string): Promise<Result<PublicNeighbor | null>> => {
  if (!supabase || !id) return ok(null)
  const published = await supabase.from("public_profiles").select(neighborColumns).eq("id", id).maybeSingle()
  if (published.error) return fail("error", "Карточка не открылась.")
  if (published.data) return ok(mapNeighbor(published.data as Record<string, unknown>))
  const rpc = await supabase.rpc("profile_card", { target: id })
  if (rpc.error) return missingRpc(rpc.error) ? ok(null) : fail("error", "Карточка не открылась.")
  const row = Array.isArray(rpc.data) ? rpc.data[0] : rpc.data
  if (!row) return ok(null)
  return ok(mapNeighbor(row as Record<string, unknown>))
}

export const deleteMyData = async (): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.rpc("delete_my_data")
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const updateResidentAdmin = async (
  profileId: string,
  patch: Partial<{
    status: Profile["status"]
    profilePublished: boolean
    trustedPublisher: boolean
    role: Profile["role"]
    chatMutedUntil: string | null
  }>
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const payload: Record<string, unknown> = {}
  if (patch.status) payload.status = patch.status
  if (patch.profilePublished !== undefined) payload.profile_published = patch.profilePublished
  if (patch.trustedPublisher !== undefined) payload.trusted_publisher = patch.trustedPublisher
  if (patch.role) payload.role = patch.role
  if (patch.chatMutedUntil !== undefined) payload.chat_muted_until = patch.chatMutedUntil
  const { error } = await supabase.from("profiles").update(payload).eq("id", profileId)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const listResidentsAdmin = async (): Promise<Result<Profile[]>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { data, error } = await supabase
    .from("profiles")
    .select(profileColumns)
    .order("created_at", { ascending: false })
    .limit(500)
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map((row) => mapProfile(row as ProfileRow)))
}
