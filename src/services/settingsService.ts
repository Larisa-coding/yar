import { defaultSettings } from "../content/defaults"
import type { MapMode, NamedOption, SchemaBounds, SiteSettings } from "../domain/models"
import { supabaseConfigured } from "../lib/env"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"

const asString = (value: unknown, fallback: string) => (typeof value === "string" ? value : fallback)
const asBoolean = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback)
const asNumber = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? value : fallback)

const asStringList = (value: unknown, fallback: string[]) =>
  Array.isArray(value) && value.every((item) => typeof item === "string") ? value : fallback

const asOptions = (value: unknown, fallback: NamedOption[]) => {
  if (!Array.isArray(value)) return fallback
  const options = value.flatMap((item) => {
    if (!item || typeof item !== "object") return []
    const record = item as Record<string, unknown>
    if (typeof record.id !== "string" || typeof record.label !== "string") return []
    return [{ id: record.id, label: record.label }]
  })
  return options.length > 0 ? options : fallback
}

const asBounds = (value: unknown): SchemaBounds | null => {
  if (!value || typeof value !== "object") return null
  const record = value as Record<string, unknown>
  const south = record.south
  const west = record.west
  const north = record.north
  const east = record.east
  if ([south, west, north, east].every((item) => typeof item === "number")) {
    return { south: south as number, west: west as number, north: north as number, east: east as number }
  }
  return null
}

const asMode = (value: unknown): MapMode =>
  value === "schema" || value === "both" || value === "osm" ? value : "osm"

export const mergeSettings = (rows: { setting_key: string; setting_value: unknown }[]): SiteSettings => {
  const bag = new Map(rows.map((row) => [row.setting_key, row.setting_value]))
  const sections = bag.get("sections")
  const sectionRecord = sections && typeof sections === "object" ? (sections as Record<string, unknown>) : {}
  const base = defaultSettings
  return {
    seasonTheme: bag.get("season_theme") === "summer" ? "summer" : "winter",
    musicEnabled: asBoolean(bag.get("music_enabled"), base.musicEnabled),
    musicTrackUrl: bag.get("music_track_url") === null || typeof bag.get("music_track_url") === "string"
      ? (bag.get("music_track_url") as string | null)
      : base.musicTrackUrl,
    heroTitle: asString(bag.get("hero_title"), base.heroTitle),
    heroSubtitle: asString(bag.get("hero_subtitle"), base.heroSubtitle),
    heroPhrase: asString(bag.get("hero_phrase"), base.heroPhrase),
    welcomeTitle: asString(bag.get("welcome_title"), base.welcomeTitle),
    welcomeText: asString(bag.get("welcome_text"), base.welcomeText),
    aboutText: asString(bag.get("about_text"), base.aboutText),
    privacyText: asString(bag.get("privacy_text"), base.privacyText),
    rules: asStringList(bag.get("rules"), base.rules),
    eventCategories: asOptions(bag.get("event_categories"), base.eventCategories),
    listingCategories: asOptions(bag.get("listing_categories"), base.listingCategories),
    neighborFilters: asStringList(bag.get("neighbor_filters"), base.neighborFilters),
    sections: {
      chat: asBoolean(sectionRecord.chat, true),
      market: asBoolean(sectionRecord.market, true),
      map: asBoolean(sectionRecord.map, true),
      help: asBoolean(sectionRecord.help, true)
    },
    listingTtlDays: asNumber(bag.get("listing_ttl_days"), base.listingTtlDays),
    mapMode: asMode(bag.get("map_mode")),
    schemaImageUrl:
      bag.get("schema_image_url") === null || typeof bag.get("schema_image_url") === "string"
        ? (bag.get("schema_image_url") as string | null)
        : null,
    schemaBounds: asBounds(bag.get("schema_bounds")),
    mapAdminNote: asString(bag.get("map_admin_note"), "")
  }
}

export const loadSettings = async (): Promise<Result<SiteSettings>> => {
  if (!supabaseConfigured || !supabase) return ok(defaultSettings)
  const { data, error } = await supabase.from("site_settings").select("setting_key, setting_value")
  if (error) return fromSupabaseError(error)
  return ok(mergeSettings(data ?? []))
}

const settingKey: Record<keyof SiteSettings, string> = {
  seasonTheme: "season_theme",
  musicEnabled: "music_enabled",
  musicTrackUrl: "music_track_url",
  heroTitle: "hero_title",
  heroSubtitle: "hero_subtitle",
  heroPhrase: "hero_phrase",
  welcomeTitle: "welcome_title",
  welcomeText: "welcome_text",
  aboutText: "about_text",
  privacyText: "privacy_text",
  rules: "rules",
  eventCategories: "event_categories",
  listingCategories: "listing_categories",
  neighborFilters: "neighbor_filters",
  sections: "sections",
  listingTtlDays: "listing_ttl_days",
  mapMode: "map_mode",
  schemaImageUrl: "schema_image_url",
  schemaBounds: "schema_bounds",
  mapAdminNote: "map_admin_note"
}

export const saveSettings = async (settings: SiteSettings): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const rows = (Object.keys(settingKey) as Array<keyof SiteSettings>).map((key) => ({
    setting_key: settingKey[key],
    setting_value: settings[key]
  }))
  const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "setting_key" })
  if (error) return fromSupabaseError(error)
  return ok(null)
}
