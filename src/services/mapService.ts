import type { GeoJsonLine, HouseMarker, Street } from "../domain/models"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"

const asLine = (value: unknown): GeoJsonLine | null => {
  if (!value || typeof value !== "object") return null
  const record = value as { type?: string; coordinates?: unknown }
  if (record.type !== "LineString" || !Array.isArray(record.coordinates)) return null
  const coordinates = record.coordinates.filter(
    (pair): pair is [number, number] =>
      Array.isArray(pair) && pair.length >= 2 && typeof pair[0] === "number" && typeof pair[1] === "number"
  )
  return coordinates.length >= 2 ? { type: "LineString", coordinates } : null
}

const mapStreet = (row: {
  id: string
  name: string
  geometry: unknown
  label_lat: number | null
  label_lng: number | null
  map_order: number
  is_active: boolean
  source: Street["source"]
}): Street => ({
  id: row.id,
  name: row.name,
  geometry: asLine(row.geometry),
  labelLat: row.label_lat,
  labelLng: row.label_lng,
  mapOrder: row.map_order,
  isActive: row.is_active,
  source: row.source
})

export const listStreets = async (includeHidden = false): Promise<Result<Street[]>> => {
  if (!supabase) return ok([])
  let query = supabase
    .from("streets")
    .select("id, name, geometry, label_lat, label_lng, map_order, is_active, source")
    .order("map_order")
  if (!includeHidden) query = query.eq("is_active", true)
  const { data, error } = await query
  if (error) return fromSupabaseError(error)
  return ok((data ?? []).map((row) => mapStreet(row as Parameters<typeof mapStreet>[0])))
}

export const saveStreet = async (street: {
  id?: string
  name: string
  geometry: GeoJsonLine
  labelLat: number
  labelLng: number
}): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const payload = {
    name: street.name.trim(),
    geometry: street.geometry,
    label_lat: street.labelLat,
    label_lng: street.labelLng,
    source: "admin_schema"
  }
  const query = street.id
    ? supabase.from("streets").update(payload).eq("id", street.id)
    : supabase.from("streets").insert(payload)
  const { error } = await query
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const setStreetActive = async (id: string, isActive: boolean): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("streets").update({ is_active: isActive }).eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const listHouses = async (includeHidden = false): Promise<Result<HouseMarker[]>> => {
  if (!supabase) return ok([])
  let query = supabase
    .from("houses")
    .select("id, street_id, house_label, approximate_lat, approximate_lng, is_visible")
  if (!includeHidden) query = query.eq("is_visible", true)
  const { data, error } = await query
  if (error) return fromSupabaseError(error)
  return ok(
    (data ?? []).map((row) => ({
      id: row.id as string,
      streetId: (row.street_id as string | null) ?? null,
      houseLabel: row.house_label as string,
      approximateLat: row.approximate_lat as number,
      approximateLng: row.approximate_lng as number,
      isVisible: Boolean(row.is_visible)
    }))
  )
}

export const saveHouse = async (house: {
  id?: string
  streetId: string | null
  houseLabel: string
  approximateLat: number
  approximateLng: number
}): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const payload = {
    street_id: house.streetId,
    house_label: house.houseLabel.trim(),
    approximate_lat: house.approximateLat,
    approximate_lng: house.approximateLng
  }
  const query = house.id
    ? supabase.from("houses").update(payload).eq("id", house.id)
    : supabase.from("houses").insert(payload)
  const { error } = await query
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const setHouseVisible = async (id: string, isVisible: boolean): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("houses").update({ is_visible: isVisible }).eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}
