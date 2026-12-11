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
