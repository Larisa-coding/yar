const phoneQuery = "(hover: none) and (pointer: coarse)"

let lastAt = 0
let lastReason = ""

const onPhone = () => typeof window !== "undefined" && window.matchMedia(phoneQuery).matches

export const lightHaptic = (reason = "tap") => {
  if (!onPhone()) return
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return
  const now = Date.now()
  const sameMoment = reason === lastReason && now - lastAt < (reason === "tap" ? 80 : 600)
  if (sameMoment) return
  lastAt = now
  lastReason = reason
  navigator.vibrate(10)
}

export const confirmHaptic = (reason: string) => {
  const text = reason.trim()
  if (!text) return
  lightHaptic(text)
}
