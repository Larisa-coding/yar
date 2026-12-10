import { Link } from "react-router-dom"
import { categoryLabel } from "../../content/defaults"
import type { EventCard } from "../../domain/models"
import { formatEventWhen } from "../../lib/time"
import { useSeason } from "../../state/SeasonProvider"
import { useSettings } from "../../state/SettingsProvider"

export const EventCardView = ({ event }: { event: EventCard }) => {
  const { settings } = useSettings()
  const { season } = useSeason()
  const place = event.streetName || event.locationText
  return (
    <article className="flex h-full w-full min-w-0 flex-col border border-line/25 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-xl text-ink">{event.title}</h3>
        {season === "winter" ? <span aria-hidden className="text-gold">✦</span> : null}
      </div>
      <p className="mt-2 font-semibold text-spruce">{formatEventWhen(event)}</p>
      <p className="mt-1">{place}</p>
      <p className="mt-3 line-clamp-3 text-ink/80">{event.description}</p>
      <p className="mt-3">
        {event.authorName}
        {event.authorStreetLabel ? ` · ${event.authorStreetLabel}` : ""}
      </p>
      <p className="mt-1 font-semibold">{event.goingCount} хотят прийти</p>
      {event.category ? <p className="mt-1 text-ink/70">{categoryLabel(settings.eventCategories, event.category)}</p> : null}
      {event.status !== "published" ? (
        <p className="mt-2 font-bold text-clay">{event.status === "completed" ? "В архиве" : event.status}</p>
      ) : null}
      <Link to={`/events/${event.id}`} className="mt-4 inline-flex min-h-12 items-center font-bold text-spruce">
        Подробнее
      </Link>
    </article>
  )
}
