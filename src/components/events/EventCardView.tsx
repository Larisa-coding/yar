import { Link } from "react-router-dom"
import type { EventCard } from "../../domain/models"
import { formatEventWhen } from "../../lib/time"

export const EventCardView = ({ event }: { event: EventCard }) => {
  const place = event.locationText || event.streetName
  return (
    <article className="event-glass flex h-full w-full min-w-0 flex-col p-5">
      {event.coverUrl ? (
        <img src={event.coverUrl} alt="" className="mb-4 aspect-[16/9] w-full rounded-lg object-cover" />
      ) : null}
      <h3 className="min-w-0 text-xl text-ink">{event.title}</h3>
      {formatEventWhen(event) ? <p className="mt-2 font-medium text-spruce">{formatEventWhen(event)}</p> : null}
      {place ? <p className="mt-1">{place}</p> : null}
      {event.description ? <p className="mt-3 whitespace-pre-wrap leading-relaxed text-ink/80">{event.description}</p> : null}
      <p className="mt-3">{event.authorName}</p>
      <Link
        to={`/events/${event.id}`}
        className="mt-5 inline-flex min-h-14 w-full items-center justify-center rounded-full border border-pine/40 px-4 font-medium"
      >
        Подробнее
      </Link>
    </article>
  )
}
