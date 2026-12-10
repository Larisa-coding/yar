import { villageRoads } from "../content/villageRoads"

const earth = 6371000
const toRad = (value: number) => (value * Math.PI) / 180

const plane = (lat: number, lng: number, lat0: number) => ({
  x: toRad(lng) * Math.cos(toRad(lat0)) * earth,
  y: toRad(lat) * earth
})

export type RoadHit = {
  wayId: number
  lat: number
  lng: number
  meters: number
}

export const nearestRoad = (lat: number, lng: number): RoadHit | null => {
  let best: RoadHit | null = null
  for (const road of villageRoads) {
    for (let index = 1; index < road.points.length; index += 1) {
      const [aLat, aLng] = road.points[index - 1]
      const [bLat, bLng] = road.points[index]
      const origin = plane(aLat, aLng, lat)
      const end = plane(bLat, bLng, lat)
      const point = plane(lat, lng, lat)
      const dx = end.x - origin.x
      const dy = end.y - origin.y
      const length = dx * dx + dy * dy
      const t = length === 0 ? 0 : Math.min(1, Math.max(0, ((point.x - origin.x) * dx + (point.y - origin.y) * dy) / length))
      const latHit = aLat + (bLat - aLat) * t
      const lngHit = aLng + (bLng - aLng) * t
      const meters = Math.hypot(point.x - (origin.x + dx * t), point.y - (origin.y + dy * t))
      if (!best || meters < best.meters - 0.01 || (Math.abs(meters - best.meters) <= 0.01 && road.wayId < best.wayId)) {
        best = { wayId: road.wayId, lat: latHit, lng: lngHit, meters }
      }
    }
  }
  return best
}
