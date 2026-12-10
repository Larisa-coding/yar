import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { SchemeBoard } from "../components/map/SchemeBoard"
import { Notice } from "../components/ui/Notice"
import type { EventCard } from "../domain/models"
import { readSchemePoint } from "../lib/schemePoint"
import { formatEventWhen } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { listShownEvents, subscribeToEvents } from "../services/eventService"
import { useSettings } from "../state/SettingsProvider"
import { useAuth } from "../state/AuthProvider"

export const MapPage = () => {
  usePageTitle("Схема посёлка")
  const { settings } = useSettings()
  const { profile } = useAuth()
  const [events, setEvents] = useState<EventCard[]>([])
  const [message, setMessage] = useState("")

  const load = async () => {
    const eventResult = await listShownEvents(profile?.id)
    if (eventResult.ok) setEvents(eventResult.data)
    else setMessage(eventResult.message)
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

  const visible = events.filter((event) => event.status === "published" || event.status === "pending")
  const placed = visible.flatMap((event) => {
    const point = readSchemePoint(event.streetLat, event.streetLng)
    const when = formatEventWhen(event)
    return point ? [{ id: event.id, title: event.title, point, ...(when ? { when } : {}) }] : []
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl text-pine">Схема посёлка</h1>
        <Link to="/events/new" className="inline-flex min-h-14 items-center rounded-full bg-pine px-5 font-medium text-milk">
          Добавить своё
        </Link>
      </div>
      {message ? <Notice tone="bad">{message}</Notice> : null}
      <SchemeBoard events={placed} />
      {visible.length > placed.length ? (
        <ul className="flex flex-wrap gap-2">
          {visible
            .filter((event) => !readSchemePoint(event.streetLat, event.streetLng))
            .map((event) => (
              <li key={event.id}>
                <Link to={`/events/${event.id}`} className="event-glass inline-flex rounded-full px-3 py-2 text-ink">
                  {event.title}
                </Link>
              </li>
            ))}
        </ul>
      ) : null}
    </div>
  )
}
