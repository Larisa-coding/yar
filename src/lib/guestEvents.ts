const storageKey = "yar-guest-events"

/** Уже опубликованное гостевое «Давайте пить чай»: id в браузере не записывался. */
export const legacyGuestTeaEventId = "be1dad5b-9af1-4c0c-8be9-4ad06524f7c3"

export const isLegacyTeaEvent = (event: { id: string; title: string }) =>
  event.id === legacyGuestTeaEventId || /пить\s+чай/i.test(event.title)

let visitorIpCache: Promise<string> | null = null

export const visitorIp = () => {
  if (!visitorIpCache) visitorIpCache = loadVisitorIp()
  return visitorIpCache
}

const loadVisitorIp = async () => {
  const { supabase } = await import("./supabase")
  if (supabase) {
    const rpc = await supabase.rpc("request_client_ip")
    const seen = rpc.data
    if (!rpc.error && typeof seen === "string" && seen.trim()) return seen.trim()
  }
  try {
    const response = await fetch("https://api.ipify.org?format=json")
    if (!response.ok) return ""
    const body = (await response.json()) as { ip?: unknown }
    return typeof body.ip === "string" ? body.ip.trim() : ""
  } catch {
    return ""
  }
}

const readIds = () => {
  if (typeof window === "undefined") return []
  try {
    const parsed = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]") as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0)
  } catch {
    return []
  }
}

export const rememberGuestEvent = (id: string) => {
  if (!id || typeof window === "undefined") return
  const ids = readIds()
  if (ids.includes(id)) return
  window.localStorage.setItem(storageKey, JSON.stringify([...ids, id].slice(-40)))
}

export const forgetGuestEvent = (id: string) => {
  if (typeof window === "undefined") return
  window.localStorage.setItem(storageKey, JSON.stringify(readIds().filter((item) => item !== id)))
}

export const isGuestEvent = (id: string) => readIds().includes(id)

const rsvpTokenKey = "yar-guest-rsvp-token"
const rsvpEventsKey = "yar-guest-rsvps"

const readRsvpIds = () => {
  if (typeof window === "undefined") return []
  try {
    const parsed = JSON.parse(window.localStorage.getItem(rsvpEventsKey) ?? "[]") as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0)
  } catch {
    return []
  }
}

export const guestRsvpToken = () => {
  if (typeof window === "undefined") return ""
  const existing = window.localStorage.getItem(rsvpTokenKey)?.trim() ?? ""
  if (existing.length >= 16) return existing
  const next = crypto.randomUUID()
  window.localStorage.setItem(rsvpTokenKey, next)
  return next
}

export const rememberGuestRsvp = (id: string) => {
  if (!id || typeof window === "undefined") return
  const ids = readRsvpIds()
  if (ids.includes(id)) return
  window.localStorage.setItem(rsvpEventsKey, JSON.stringify([...ids, id].slice(-40)))
}

export const forgetGuestRsvp = (id: string) => {
  if (typeof window === "undefined") return
  window.localStorage.setItem(rsvpEventsKey, JSON.stringify(readRsvpIds().filter((item) => item !== id)))
  forgetGuestPhone(id)
}

const guestPhonesKey = "yar-guest-rsvp-phones"

export type GuestPhoneMark = { phone: string; signupId: string }

const readGuestPhones = () => {
  if (typeof window === "undefined") return {} as Record<string, GuestPhoneMark>
  try {
    const parsed = JSON.parse(window.localStorage.getItem(guestPhonesKey) ?? "{}") as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {}
    return Object.fromEntries(
      Object.entries(parsed).flatMap(([eventId, value]) => {
        if (!value || typeof value !== "object" || Array.isArray(value)) return []
        const phone = "phone" in value && typeof value.phone === "string" ? value.phone.trim() : ""
        const signupId = "signupId" in value && typeof value.signupId === "string" ? value.signupId.trim() : ""
        if (!phone) return []
        return [[eventId, { phone, signupId }]]
      })
    )
  } catch {
    return {}
  }
}

export const rememberGuestPhone = (eventId: string, phone: string, signupId: string) => {
  if (!eventId || typeof window === "undefined") return
  const phoneText = phone.trim()
  if (phoneText.length < 5) return
  const all = readGuestPhones()
  all[eventId] = { phone: phoneText, signupId: signupId.trim() }
  window.localStorage.setItem(guestPhonesKey, JSON.stringify(all))
}

export const readGuestPhone = (eventId: string): GuestPhoneMark => readGuestPhones()[eventId] ?? { phone: "", signupId: "" }

export const forgetGuestPhone = (eventId: string) => {
  if (!eventId || typeof window === "undefined") return
  const all = readGuestPhones()
  delete all[eventId]
  window.localStorage.setItem(guestPhonesKey, JSON.stringify(all))
}

export const isGuestRsvp = (id: string) => readRsvpIds().includes(id)

const eventPhonesKey = "yar-event-phones"

const readEventPhones = () => {
  if (typeof window === "undefined") return {} as Record<string, string>
  try {
    const parsed = JSON.parse(window.localStorage.getItem(eventPhonesKey) ?? "{}") as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {}
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[0] === "string" && typeof entry[1] === "string")
    )
  } catch {
    return {}
  }
}

export const rememberEventPhone = (eventId: string, phone: string) => {
  if (!eventId || typeof window === "undefined") return
  const phoneText = phone.trim()
  if (phoneText.length < 5) return
  const all = readEventPhones()
  all[eventId] = phoneText
  window.localStorage.setItem(eventPhonesKey, JSON.stringify(all))
}

export const readEventPhone = (eventId: string) => readEventPhones()[eventId]?.trim() ?? ""
