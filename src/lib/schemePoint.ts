export type SchemePoint = { x: number; y: number }

const clamp = (value: number) => Math.min(0.98, Math.max(0.02, value))

export const storeSchemePoint = (point: SchemePoint) => ({
  lat: -clamp(point.y),
  lng: -clamp(point.x)
})

export const readSchemePoint = (lat: number | null, lng: number | null): SchemePoint | null => {
  if (lat === null || lng === null || lat >= 0 || lng >= 0) return null
  return { x: clamp(-lng), y: clamp(-lat) }
}
