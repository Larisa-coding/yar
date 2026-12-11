import type { Favorite, ReportItem, ReportTarget } from "../domain/models"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"
import { validateReport } from "../lib/validators"

export const listFavorites = async (profileId: string): Promise<Result<Favorite[]>> => {
  if (!supabase) return ok([])
  const { data, error } = await supabase
    .from("favorites")
    .select("id, target_type, target_id")
    .eq("user_id", profileId)
  if (error) return fromSupabaseError(error)
  return ok(
    (data ?? []).map((row) => ({
      id: row.id as string,
      targetType: row.target_type as Favorite["targetType"],
      targetId: row.target_id as string
    }))
  )
}

export const toggleFavorite = async (
  profileId: string,
  targetType: Favorite["targetType"],
  targetId: string,
  existingId: string | null
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  if (existingId) {
    const { error } = await supabase.from("favorites").delete().eq("id", existingId)
    if (error) return fromSupabaseError(error)
    return ok(null)
  }
  const { error } = await supabase.from("favorites").insert({
    user_id: profileId,
    target_type: targetType,
    target_id: targetId
  })
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const deleteFavorite = async (id: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("favorites").delete().eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const sendReport = async (
  reporterId: string,
  targetType: ReportTarget,
  targetId: string,
  reason: string
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const problem = validateReport(reason)
  if (problem) return fail("validation", problem)
  const { error } = await supabase.from("reports").insert({
    reporter_id: reporterId,
    target_type: targetType,
    target_id: targetId,
    reason: reason.trim(),
    status: "open"
  })
  if (error) return fromSupabaseError(error)
  return ok(null)
}

export const listReports = async (): Promise<Result<ReportItem[]>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { data, error } = await supabase
    .from("reports")
    .select("id, reporter_id, target_type, target_id, reason, status, created_at")
    .order("created_at", { ascending: false })
    .limit(200)
  if (error) return fromSupabaseError(error)
  return ok(
    (data ?? []).map((row) => ({
      id: row.id as string,
      reporterId: row.reporter_id as string,
      targetType: row.target_type as ReportTarget,
      targetId: row.target_id as string,
      reason: row.reason as string,
      status: row.status as ReportItem["status"],
      createdAt: row.created_at as string
    }))
  )
}

export const setReportStatus = async (
  id: string,
  status: ReportItem["status"]
): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("reports").update({ status }).eq("id", id)
  if (error) return fromSupabaseError(error)
  return ok(null)
}
