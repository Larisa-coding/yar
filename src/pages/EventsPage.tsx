import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { EventCardView } from "../components/events/EventCardView"
import { EmptyState } from "../components/ui/EmptyState"
import { Notice } from "../components/ui/Notice"
import type { EventCard } from "../domain/models"
import { irkutskToday } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { listShownEvents } from "../services/eventService"
import { useAuth } from "../state/AuthProvider"

export const EventsPage = () => {
  usePageTitle("Все события")
  const { profile } = useAuth()
  const [events, setEvents] = useState<EventCard[]>([])
  const [message, setMessage] = useState("")
  const [tab, setTab] = useState<"upcoming" | "past" | "mine">("upcoming")

  useEffect(() => {
    void listShownEvents(profile?.id).then((result) => {
      if (result.ok) {
        setEvents(result.data)
        setMessage("")
      } else setMessage(result.message)
    })
  }, [profile?.id])

  const today = irkutskToday()
  const mine = events.filter((event) => profile && event.authorId === profile.id)
  const published = events.filter((event) => event.status === "published" || event.status === "pending")
  const dated = (event: EventCard) => Boolean(event.dateIsConfirmed && event.eventDate)
  const upcoming = published.filter((event) => dated(event) && event.eventDate! >= today)
  const past = published.filter((event) => event.status === "completed" || (dated(event) && event.eventDate! < today))
  const shown = tab === "upcoming" ? upcoming : tab === "past" ? past : mine

  return (
    <div className="space-y-5">
      <h1 className="text-4xl text-pine">Все события</h1>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["upcoming", "Предстоящие"],
            ["past", "Прошедшие"],
            ["mine", "Мои"]
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className={`chip ${tab === id ? "bg-pine text-milk" : "glass"}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {message ? <Notice tone="bad">{message}</Notice> : null}
      {tab === "mine" && !profile ? <Notice>Войдите, чтобы увидеть свои события. Список не подменяем.</Notice> : null}
      {shown.length === 0 ? (
        <EmptyState title="Здесь пока пусто" text="Когда появятся публикации, они встанут в эту ленту." action={<Link to="/events/new" className="font-medium text-spruce">Предложить событие</Link>} />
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
