import { useEffect, useState } from "react"
import { VillageMap } from "../components/map/VillageMap"
import { Notice } from "../components/ui/Notice"
import type { EventCard, HouseMarker, PublicNeighbor, Street } from "../domain/models"
import { usePageTitle } from "../lib/usePageTitle"
import { listShownEvents } from "../services/eventService"
import { listHouses, listStreets } from "../services/mapService"
import { loadNeighbors } from "../services/profileService"
import { useSettings } from "../state/SettingsProvider"
import { subscribeToEvents } from "../services/eventService"
import { useAuth } from "../state/AuthProvider"

const filters = [
  ["events", "Все события"],
  ["fresh", "Новые"],
  ["homes", "Дома жителей"],
  ["services", "Услуги соседей"]
] as const

export const MapPage = () => {
  usePageTitle("Карта жителей")
  const { settings } = useSettings()
  const { profile } = useAuth()
  const [events, setEvents] = useState<EventCard[]>([])
  const [neighbors, setNeighbors] = useState<PublicNeighbor[]>([])
  const [streets, setStreets] = useState<Street[]>([])
  const [houses, setHouses] = useState<HouseMarker[]>([])
  const [message, setMessage] = useState("")
  const [active, setActive] = useState<Record<(typeof filters)[number][0], boolean>>({
    events: true,
    fresh: false,
    homes: true,
    services: false
  })

  const load = async () => {
    const [eventResult, people, streetResult, houseResult] = await Promise.all([
      listShownEvents(profile?.id),
      loadNeighbors(),
      listStreets(),
      listHouses()
    ])
    if (eventResult.ok) setEvents(eventResult.data)
    else setMessage(eventResult.message)
    if (people.ok) setNeighbors(people.data)
    if (streetResult.ok) setStreets(streetResult.data)
    if (houseResult.ok) setHouses(houseResult.data)
  }

  useEffect(() => {
    void load()
    return subscribeToEvents(() => {
      void load()
    })
  }, [profile?.id])

  if (!settings.sections.map) {
    return <Notice>Карта сейчас выключена.</Notice>
  }

  const unplaced = events.filter(
    (event) =>
      (event.status === "published" || event.status === "pending") &&
      (event.streetLat === null || event.streetLng === null)
  )

  return (
    <div className="space-y-4">
      <h1 className="text-4xl text-pine">Карта жителей</h1>
      <div className="flex flex-wrap gap-2">
        {filters.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={active[id]}
            className={`chip ${active[id] ? "bg-pine text-milk" : "glass"}`}
            onClick={() => setActive((current) => ({ ...current, [id]: !current[id] }))}
          >
            {label}
          </button>
        ))}
      </div>
      {message ? <Notice tone="bad">{message}</Notice> : null}
      <p className="text-sm text-muted">
        Карта ©{" "}
        <a className="underline" href="https://www.openstreetmap.org/copyright">
          участники OpenStreetMap
        </a>
      </p>
      <VillageMap
        events={events}
        neighbors={neighbors}
        streets={streets}
        houses={houses}
        mode={settings.mapMode}
        schemaUrl={settings.schemaImageUrl}
        schemaBounds={settings.schemaBounds}
        showEvents={active.events}
        showNew={active.fresh}
        showHomes={active.homes}
        showServices={active.services}
      />
      {settings.mapAdminNote ? <p>{settings.mapAdminNote}</p> : null}
      <section>
        <h2 className="text-2xl font-medium">События без точки</h2>
        {unplaced.length === 0 ? <p className="mt-2">Все опубликованные события либо на карте, либо их ещё нет.</p> : null}
        <ul className="mt-2 space-y-2">
          {unplaced.map((event) => (
            <li key={event.id} className="plaque p-3">
              {event.title}. {event.locationText}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
