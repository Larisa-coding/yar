import L from "leaflet"
import { useEffect, useMemo, useState } from "react"
import { AttributionControl, MapContainer, ImageOverlay, Marker, Polygon, Polyline, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet"
import { Link } from "react-router-dom"
import { villageBounds, villageCenter, villagePolygon } from "../../content/villageGeo"
import { villageRoads } from "../../content/villageRoads"
import type { EventCard, HouseMarker, MapMode, PublicNeighbor, SchemaBounds, Street } from "../../domain/models"
import { formatEventWhen } from "../../lib/time"
import "leaflet/dist/leaflet.css"
import "./leaflet-theme.css"

type VillageMapProps = {
  events: EventCard[]
  neighbors: PublicNeighbor[]
  streets: Street[]
  houses: HouseMarker[]
  mode: MapMode
  schemaUrl: string | null
  schemaBounds: SchemaBounds | null
  showEvents: boolean
  showNew: boolean
  showHomes: boolean
  showServices: boolean
  onMapClick?: (lat: number, lng: number) => void
  onHouseMove?: (id: string, lat: number, lng: number) => void
  pin?: { lat: number; lng: number } | null
  activeWayId?: number | null
  interactive?: boolean
  heightClass?: string
}

const markerIcon = (label: string, background: string, color = "#f4efe6") =>
  L.divIcon({
    className: "",
    html: `<div style="display:grid;place-items:center;width:32px;height:32px;border-radius:999px;background:${background};color:${color};font:500 13px Manrope,sans-serif;border:1px solid rgba(215,228,207,.55);box-shadow:0 8px 18px rgba(0,0,0,.28)">${label}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  })

const isFresh = (event: EventCard) => Date.now() - new Date(event.createdAt).getTime() < 7 * 24 * 60 * 60 * 1000

export const VillageMap = ({
  events,
  neighbors,
  streets,
  houses,
  mode,
  schemaUrl,
  schemaBounds,
  showEvents,
  showNew,
  showHomes,
  showServices,
  onMapClick,
  onHouseMove,
  pin = null,
  activeWayId = null,
  interactive = false,
  heightClass = "h-[68vh] min-h-[420px] w-full"
}: VillageMapProps) => {
  const [coarse, setCoarse] = useState(false)
  const [active, setActive] = useState(true)

  useEffect(() => {
    if (interactive) {
      setCoarse(false)
      setActive(true)
      return
    }
    const media = window.matchMedia("(pointer: coarse), (max-width: 767px)")
    const apply = () => {
      setCoarse(media.matches)
      setActive(!media.matches)
    }
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [interactive])

  const visibleEvents = useMemo(() => {
    const published = events.filter(
      (event) =>
        (event.status === "published" || event.status === "pending") &&
        event.streetLat !== null &&
        event.streetLng !== null
    )
    if (!showEvents && !showNew) return []
    if (showNew && !showEvents) return published.filter(isFresh)
    if (showNew) return published
    return published
  }, [events, showEvents, showNew])

  const groups = useMemo(() => {
    const bag = new Map<string, EventCard[]>()
    visibleEvents.forEach((event) => {
      const key = event.streetId ?? `${event.streetLat}:${event.streetLng}`
      bag.set(key, [...(bag.get(key) ?? []), event])
    })
    return [...bag.values()]
  }, [visibleEvents])

  const homes = neighbors.filter((person) => showHomes && person.approximateMapLat !== null && person.approximateMapLng !== null)
  const services = neighbors.filter(
    (person) => showServices && person.services.trim() && person.approximateMapLat !== null && person.approximateMapLng !== null
  )
  const showTiles = mode !== "schema"
  const overlayBounds = schemaBounds ?? villageBounds

  return (
    <div className="plaque relative overflow-hidden">
      <MapContainer
        center={[villageCenter.lat, villageCenter.lng]}
        zoom={15}
        className={`${heightClass} bg-snow`}
        attributionControl={false}
        scrollWheelZoom={active}
        dragging={active}
        touchZoom={active}
        doubleClickZoom={active}
        boxZoom={active}
        keyboard={active}
      >
        {showTiles ? (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        ) : null}
        {showTiles ? <AttributionControl position="bottomleft" prefix={false} /> : null}
        {mode !== "schema" ? (
          <Polygon
            positions={villagePolygon}
            pathOptions={{ color: "#d7e4cf", weight: 1.4, fillColor: "#d7e4cf", fillOpacity: 0.08 }}
            eventHandlers={onMapClick ? { click: (event) => onMapClick(event.latlng.lat, event.latlng.lng) } : undefined}
          />
        ) : null}
        {villageRoads.map((road) => (
          <Polyline
            key={road.wayId}
            positions={road.points}
            pathOptions={{
              color: road.wayId === activeWayId ? "#f4f7f1" : "#d7e4cf",
              weight: road.wayId === activeWayId ? 5 : 3,
              opacity: road.wayId === activeWayId ? 0.95 : 0.55
            }}
            eventHandlers={onMapClick ? { click: (event) => onMapClick(event.latlng.lat, event.latlng.lng) } : undefined}
          />
        ))}
        {schemaUrl && mode !== "osm" ? (
          <ImageOverlay url={schemaUrl} bounds={[[overlayBounds.south, overlayBounds.west], [overlayBounds.north, overlayBounds.east]]} opacity={0.92} />
        ) : null}
        {streets.map((street) =>
          street.geometry ? (
            <Polyline
              key={street.id}
              positions={street.geometry.coordinates.map(([lng, lat]) => [lat, lng])}
              pathOptions={{ color: "#d7e4cf", weight: 2 }}
            />
          ) : null
        )}
        {houses.map((house) => (
          <Marker
            key={house.id}
            position={[house.approximateLat, house.approximateLng]}
            icon={markerIcon(house.houseLabel.slice(0, 2), "#102019")}
            draggable={Boolean(onHouseMove)}
            eventHandlers={onHouseMove ? {
              dragend: (event) => {
                const marker = event.target as L.Marker
                const point = marker.getLatLng()
                onHouseMove(house.id, point.lat, point.lng)
              }
            } : undefined}
          >
            <Popup>
              <strong>Метка схемы: {house.houseLabel}</strong>
              <p>Это рисунок посёлка, не карточка жителя и не скрытый номер дома.</p>
            </Popup>
          </Marker>
        ))}
        {groups.map((group) => {
          const first = group[0]
          if (first.streetLat === null || first.streetLng === null) return null
          return (
            <Marker key={first.streetId ?? first.id} position={[first.streetLat, first.streetLng]} icon={markerIcon(group.length > 1 ? String(group.length) : "●", isFresh(first) ? "#d7e4cf" : "#102019", isFresh(first) ? "#102019" : "#e7efe4")}>
              <Popup>
                {group.map((event) => (
                  <div key={event.id} className="mb-2">
                    <strong>{event.title}</strong>
                    {formatEventWhen(event) ? <p>{formatEventWhen(event)}</p> : null}
                    <p>{event.authorName}</p>
                    <p>{event.description}</p>
                    <Link to={`/events/${event.id}`}>Подробнее</Link>
                  </div>
                ))}
              </Popup>
            </Marker>
          )
        })}
        {homes.map((person) => (
          <Marker key={person.id} position={[person.approximateMapLat ?? 0, person.approximateMapLng ?? 0]} icon={markerIcon("⌂", "#102019")}>
            <Popup>
              <strong>{person.displayName}</strong>
              {person.about ? <p>{person.about}</p> : null}
              <Link to={`/neighbors#${person.id}`}>Посмотреть профиль</Link>
            </Popup>
          </Marker>
        ))}
        {services
          .filter(() => !showHomes)
          .map((person) => (
            <Marker key={`service-${person.id}`} position={[person.approximateMapLat ?? 0, person.approximateMapLng ?? 0]} icon={markerIcon("✦", "#1a2c28", "#d7e4cf")}>
              <Popup>
                <strong>{person.displayName}</strong>
                <p>{person.services}</p>
                <Link to={`/neighbors#${person.id}`}>Посмотреть профиль</Link>
              </Popup>
            </Marker>
          ))}
        {pin ? <Marker position={[pin.lat, pin.lng]} icon={markerIcon("●", "#d7e4cf", "#102019")} /> : null}
        {pin ? <Recenter lat={pin.lat} lng={pin.lng} /> : null}
        {onMapClick ? (
          <ClickCatcher
            onPick={onMapClick}
          />
        ) : null}
      </MapContainer>
      {coarse && !active ? (
        <button
          type="button"
          className="absolute left-16 right-3 top-3 z-[500] rounded-xl border border-line/15 glass px-4 py-3 text-center font-medium text-ink shadow-soft"
          onClick={() => setActive(true)}
        >
          Нажмите, чтобы двигать карту
        </button>
      ) : null}
    </div>
  )
}

const ClickCatcher = ({ onPick }: { onPick: (lat: number, lng: number) => void }) => {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng)
    }
  })
  return null
}

const Recenter = ({ lat, lng }: { lat: number; lng: number }) => {
  const map = useMap()
  useEffect(() => {
    map.panTo([lat, lng])
  }, [lat, lng, map])
  return null
}
