const storageKey = "yar-guest-events"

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
