import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { EventCardView } from "../components/events/EventCardView"
import { EmptyState } from "../components/ui/EmptyState"
import { Notice } from "../components/ui/Notice"
import type { EventCard } from "../domain/models"
import { irkutskToday } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { listMyEvents, listPublicEvents } from "../services/eventService"
import { useAuth } from "../state/AuthProvider"

export const EventsPage = () => {
  usePageTitle("Все события")
  const { profile } = useAuth()
  const [events, setEvents] = useState<EventCard[]>([])
  const [mine, setMine] = useState<EventCard[]>([])
  const [message, setMessage] = useState("")
  const [tab, setTab] = useState<"upcoming" | "undated" | "archive" | "mine">("upcoming")

  useEffect(() => {
    void listPublicEvents().then((result) => {
      if (result.ok) setEvents(result.data)
      else setMessage(result.message)
    })
  }, [])

  useEffect(() => {
    if (!profile) return
    void listMyEvents(profile.id).then((result) => {
      if (result.ok) setMine(result.data)
    })
  }, [profile])

  const today = irkutskToday()
  const published = events.filter((event) => event.status === "published")
  const upcoming = published.filter((event) => event.dateIsConfirmed && event.eventDate && event.eventDate >= today)
  const undated = published.filter((event) => !event.dateIsConfirmed || !event.eventDate)
  const archive = events.filter((event) => event.status === "completed" || (event.dateIsConfirmed && event.eventDate && event.eventDate < today))
  const shown = tab === "upcoming" ? upcoming : tab === "undated" ? undated : tab === "archive" ? archive : mine

  return (
    <div className="space-y-5">
      <h1 className="text-4xl font-extrabold text-spruce">Все события</h1>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["upcoming", "Предстоящие"],
            ["undated", "Дата уточняется"],
            ["archive", "Архив"],
            ["mine", "Мои"]
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className={`rounded-full px-4 py-2 font-bold ${tab === id ? "bg-spruce text-white" : "bg-white"}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {message ? <Notice tone="bad">{message}</Notice> : null}
      {tab === "mine" && !profile ? <Notice>Войдите, чтобы увидеть свои события. Список не подменяем.</Notice> : null}
      {shown.length === 0 ? (
        <EmptyState title="Здесь пока пусто" text="Когда появятся публикации, они встанут в эту ленту." action={<Link to="/events/new" className="font-bold text-spruce">Предложить событие</Link>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((event) => (
            <EventCardView key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  )
}
