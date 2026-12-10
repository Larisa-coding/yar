import type { Provider } from "@supabase/supabase-js"
import { supabaseAnonKey, supabaseConfigured, supabaseUrl } from "../lib/env"
import { fail, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"

export const yandexRedirectTo = "https://yar.layero.app"

const dataApiUrl = "https://data.layero.ru/yarbase"

const yandexProvider = "yandex" as Provider

const notConnected = "Яндекс не подключён. Вход не начат. Почта работает."

const settingsUrl = () => {
  const base = supabaseConfigured && supabaseUrl ? supabaseUrl.replace(/\/$/, "") : dataApiUrl
  return `${base}/auth/v1/settings`
}

export const yandexProviderEnabled = async () => {
  try {
    const headers: Record<string, string> = {}
    if (supabaseAnonKey) headers.apikey = supabaseAnonKey
    const response = await fetch(settingsUrl(), { headers })
    if (!response.ok) return false
    const body = (await response.json()) as { external?: { yandex?: boolean } }
    return body.external?.yandex === true
  } catch {
    return false
  }
}

export const startYandexLogin = async (): Promise<Result<null>> => {
  const enabled = await yandexProviderEnabled()
  if (!enabled) return fail("not_configured", notConnected)
  if (!supabase) return fail("not_configured", "Яндекс не подключён: браузер не подключён к базе. Вход не начат.")
  const { error } = await supabase.auth.signInWithOAuth({
    provider: yandexProvider,
    options: { redirectTo: yandexRedirectTo }
  })
  if (error) return fail("not_configured", notConnected)
  return ok(null)
}

export const takeYandexReturnMessage = () => {
  const params = new URLSearchParams(window.location.search)
  const code = params.get("error_code") ?? ""
  const error = params.get("error") ?? ""
  const known = code === "provider_not_configured" || code === "provider_disabled" || code === "access_denied" || code === "redirect_not_allowed" || error === "access_denied"
  if (!known) return ""
  params.delete("error")
  params.delete("error_code")
  params.delete("error_description")
  const query = params.toString()
  window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`)
  if (code === "access_denied" || error === "access_denied") return "Вход через Яндекс отменён."
  if (code === "redirect_not_allowed") return "Адрес возврата не разрешён. Вход не выполнен."
  return notConnected
}
