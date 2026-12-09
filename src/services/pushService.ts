import { supabaseConfigured, vapidPublicKey, webPushConfigured } from "../lib/env"
import { fail, fromSupabaseError, messages, ok, type Result } from "../lib/result"
import { supabase } from "../lib/supabase"

export type PushAvailability = {
  state: "local" | "off" | "unsupported" | "dev" | "ready"
  detail: string
}

export const describePush = (): PushAvailability => {
  if (!supabaseConfigured) {
    return { state: "local", detail: "База не подключена, подписка устройства не сохраняется." }
  }
  if (!webPushConfigured) {
    return {
      state: "off",
      detail: "Web Push не настроен: нет публичного VAPID-ключа. Колокольчик на сайте работает без него."
    }
  }
  if (!import.meta.env.PROD) {
    return {
      state: "dev",
      detail: "Подписка на push проверяется в собранной версии сайта. Сейчас устройство не регистрируем."
    }
  }
  if (typeof Notification === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { state: "unsupported", detail: "Этот браузер не принимает уведомления сайта." }
  }
  return {
    state: "ready",
    detail: "Разрешение спросим только после нажатия. На iPhone это работает после установки сайта на экран «Домой» и только по HTTPS."
  }
}

const urlBase64ToBytes = (value: string) => {
  const padding = "=".repeat((4 - (value.length % 4)) % 4)
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/")
  const raw = atob(base64)
  const bytes = new Uint8Array(raw.length)
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index)
  return bytes
}

export const enablePush = async (profileId: string): Promise<Result<string>> => {
  const availability = describePush()
  if (availability.state !== "ready") return fail("not_configured", availability.detail)
  const permission = await Notification.requestPermission()
  if (permission !== "granted") {
    return fail("forbidden", "Браузер не дал разрешение. Мы больше сами не спрашиваем.")
  }
  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToBytes(vapidPublicKey)
  })
  const json = subscription.toJSON()
  if (!supabase || !json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
    return fail("error", "Браузер не выдал подписку. Устройство не записано.")
  }
  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: profileId,
      kind: "webpush",
      token: json.endpoint,
      keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
      device_info: { userAgent: navigator.userAgent.slice(0, 180) },
      is_active: true
    },
    { onConflict: "user_id,token" }
  )
  if (error) return fromSupabaseError(error)
  return ok(
    "Подписка записана в базу. На экран блокировки сообщения пойдут, когда председатель развернёт серверную функцию. Пока они живут в колокольчике на сайте."
  )
}

export const disablePush = async (profileId: string): Promise<Result<null>> => {
  if (!supabase) return fail("not_configured", messages.notConfigured)
  const { error } = await supabase.from("push_subscriptions").update({ is_active: false }).eq("user_id", profileId)
  if (error) return fromSupabaseError(error)
  return ok(null)
}
