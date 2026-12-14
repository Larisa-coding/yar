let lastAt = 0
let lastReason = ""

const desktopMouse = () => {
  if (typeof window === "undefined") return true
  const fineMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches
  const touch = (navigator.maxTouchPoints ?? 0) > 0 || window.matchMedia("(pointer: coarse)").matches
  return fineMouse && !touch
}

export const lightHaptic = (reason = "tap") => {
  if (desktopMouse()) return
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return
  const now = Date.now()
  const gap = reason === "tap" ? 80 : 500
  if (reason === lastReason && now - lastAt < gap) return
  lastAt = now
  lastReason = reason
  navigator.vibrate(15)
}

export const confirmHaptic = (reason: string) => {
  const text = reason.trim()
  if (!text) return
  lightHaptic(text)
}
