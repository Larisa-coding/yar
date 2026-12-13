import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { SchemeBoard } from "../components/map/SchemeBoard"
import { Notice } from "../components/ui/Notice"
import type { EventCard } from "../domain/models"
import { eventTone } from "../lib/eventTone"
import { readSchemePoint } from "../lib/schemePoint"
import { formatEventWhen } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { listShownEvents, subscribeToEvents } from "../services/eventService"
import { useSettings } from "../state/SettingsProvider"
import { useAuth } from "../state/AuthProvider"

export const MapPage = () => {
  usePageTitle("Карта событий")
  const { settings } = useSettings()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [events, setEvents] = useState<EventCard[]>([])
  const [message, setMessage] = useState("")
  const [activeId, setActiveId] = useState<string | null>(null)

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
    if (!point) return []
    const tone = eventTone(event.accent)
    const when = formatEventWhen(event)
    return [{ id: event.id, title: event.title, point, color: tone.dot, when, line: tone.line }]
  })
  const loose = visible.filter((event) => !readSchemePoint(event.streetLat, event.streetLng))

  return (
    <div className="space-y-4">
      <h1 className="text-4xl text-pine">Карта событий</h1>
      {message ? <Notice tone="bad">{message}</Notice> : null}
      <div className="plaque min-w-0 space-y-4 p-4 md:p-7">
      <SchemeBoard
        events={placed}
        onSelect={(id) => {
          setActiveId(id)
          navigate(`/events/${id}`)
        }}
      />
      {placed.length > 0 ? (
        <ul className="space-y-1.5">
          {placed.map((event) => (
            <li key={event.id} id={`map-event-${event.id}`}>
              <Link
                to={`/events/${event.id}`}
                data-haptic
                className={`plaque flex min-h-14 min-w-0 flex-col items-stretch gap-1 px-4 py-3 text-lg ${activeId === event.id ? "ring-1 ring-white/50" : ""}`}
                style={{ borderColor: event.line }}
              >
                <span className="flex min-w-0 items-start gap-3">
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full border border-white/70" style={{ background: event.color }} />
                  <span className="min-w-0 flex-1 whitespace-normal break-words font-medium">{event.title}</span>
                </span>
                {event.when ? <span className="min-w-0 break-words pl-5 text-base text-ink">{event.when}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {loose.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {loose.map((event) => (
            <li key={event.id}>
              <Link to={`/events/${event.id}`} data-haptic className="plaque inline-flex min-h-14 items-center px-4 text-lg">
                {event.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      </div>
    </div>
  )
}
