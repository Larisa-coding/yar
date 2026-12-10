import { Link } from "react-router-dom"
import { categoryLabel } from "../../content/defaults"
import type { EventCard } from "../../domain/models"
import { formatEventWhen } from "../../lib/time"
import { useSettings } from "../../state/SettingsProvider"

export const EventCardView = ({ event }: { event: EventCard }) => {
  const { settings } = useSettings()
  const place = event.streetName || event.locationText
  return (
    <article className="plaque flex h-full w-full min-w-0 flex-col p-5">
      {event.coverUrl ? (
        <img src={event.coverUrl} alt="" className="mb-4 aspect-[16/9] w-full rounded-lg object-cover" />
      ) : null}
      <h3 className="min-w-0 text-xl text-ink">{event.title}</h3>
      <p className="mt-2 font-medium text-spruce">{formatEventWhen(event)}</p>
      <p className="mt-1">{place}</p>
      <p className="mt-3 whitespace-pre-wrap leading-relaxed text-ink/80">{event.description}</p>
      <p className="mt-3">
        {event.authorName}
        {event.authorStreetLabel ? ` · ${event.authorStreetLabel}` : ""}
      </p>
      <p className="mt-1 font-medium">{event.goingCount} хотят прийти</p>
      {event.category ? <p className="mt-1 text-muted">{categoryLabel(settings.eventCategories, event.category)}</p> : null}
      {event.status !== "published" ? (
        <p className="mt-2 font-medium text-clay">{event.status === "completed" ? "В архиве" : event.status}</p>
      ) : null}
      <Link
        to={`/events/${event.id}`}
        className="glass mt-5 inline-flex min-h-14 w-full items-center justify-center rounded-2xl border border-line/15 px-4 font-medium"
      >
        Подробнее
      </Link>
    </article>
  )
}
