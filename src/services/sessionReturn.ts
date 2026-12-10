import type { Session } from "@supabase/supabase-js"
import { supabase } from "../lib/supabase"

type AuthFailure = { message?: string; code?: string | null }

export const oauthParamsFromHref = (href: string) => {
  const url = new URL(href)
  const hash = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : "")
  return {
    accessToken: hash.get("access_token") || url.searchParams.get("access_token") || "",
    refreshToken: hash.get("refresh_token") || url.searchParams.get("refresh_token") || "",
    code: url.searchParams.get("code") ?? ""
  }
}

export const sessionFailureText = (error: AuthFailure | null) => {
  const message = error?.message ?? ""
  const code = error?.code ?? ""
  if (/verifier/i.test(message)) {
    return "Код возврата есть, а проверка входа в этом браузере не сохранилась. Сессия не записана."
  }
  if (code && /^[a-z0-9_]+$/i.test(code)) return `Сессия не сохранилась (${code}). Вход не выполнен.`
  return "Сессия не сохранилась. Вход не выполнен."
}

const stripSavedReturn = () => {
  const url = new URL(window.location.href)
  const hash = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : "")
  if (hash.has("access_token") || hash.has("refresh_token")) url.hash = ""
  url.searchParams.delete("access_token")
  url.searchParams.delete("refresh_token")
  url.searchParams.delete("expires_in")
  url.searchParams.delete("expires_at")
  url.searchParams.delete("token_type")
  url.searchParams.delete("provider_token")
  url.searchParams.delete("provider_refresh_token")
  url.searchParams.delete("code")
  url.searchParams.delete("sb_flow_id")
  const next = `${url.pathname}${url.search}${url.hash}`
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
  if (next !== current) window.history.replaceState(window.history.state, "", next)
}

// flowType pkce не сохраняет сессию из фрагмента #access_token: GoTrue считает такой адрес чужим
// и не пишет её в localStorage. Возврат Яндекса через Layero приходит именно так.
// setSession записывает пару токенов и включает автообновление. Код ?code= по-прежнему обменивается.
export const captureOAuthReturn = async (): Promise<{ session: Session | null; error: string }> => {
  if (!supabase) {
    if (typeof window === "undefined") return { session: null, error: "" }
    const params = oauthParamsFromHref(window.location.href)
    if (params.accessToken || params.refreshToken || params.code) {
      return { session: null, error: "База не подключена. Сессия из адреса не сохранена." }
    }
    return { session: null, error: "" }
  }
  const params = oauthParamsFromHref(window.location.href)
  const stored = await supabase.auth.getSession()
  if (stored.error) console.error("session", stored.error.code ?? "read_failed")
  if (stored.data.session) {
    stripSavedReturn()
    return { session: stored.data.session, error: "" }
  }
  if (params.accessToken && params.refreshToken) {
    const saved = await supabase.auth.setSession({
      access_token: params.accessToken,
      refresh_token: params.refreshToken
    })
    if (saved.error || !saved.data.session) {
      console.error("session", saved.error?.code ?? "set_failed")
      return { session: null, error: sessionFailureText(saved.error) }
    }
    stripSavedReturn()
    return { session: saved.data.session, error: "" }
  }
  if (params.accessToken || params.refreshToken) {
    return { session: null, error: "В адресе нет полной сессии. Вход не сохранён." }
  }
  if (params.code) {
    const exchanged = await supabase.auth.exchangeCodeForSession(params.code)
    if (exchanged.error || !exchanged.data.session) {
      console.error("session", exchanged.error?.code ?? "exchange_failed")
      return { session: null, error: sessionFailureText(exchanged.error) }
    }
    stripSavedReturn()
    return { session: exchanged.data.session, error: "" }
  }
  if (stored.error) return { session: null, error: sessionFailureText(stored.error) }
  return { session: null, error: "" }
}
