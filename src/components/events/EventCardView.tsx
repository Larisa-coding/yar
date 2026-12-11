import { Link } from "react-router-dom"
import type { EventCard } from "../../domain/models"
import { eventTone } from "../../lib/eventTone"
import { formatRubles } from "../../lib/price"
import { formatCivilDate, formatEventWhen } from "../../lib/time"

export const EventCardView = ({ event, home = false }: { event: EventCard; home?: boolean }) => {
  if (home) {
    const tone = eventTone(event.accent)
    const date = event.dateIsConfirmed && event.eventDate ? formatCivilDate(event.eventDate) : ""
    const time = event.eventTime ? `${event.eventTime.slice(0, 5)} Иркутск` : ""
    const price = formatRubles(event.price)
    return (
      <Link
        to={`/events/${event.id}`}
        data-haptic
        className="event-glass block min-w-0 p-5"
        style={{ borderColor: tone.line, background: tone.wash }}
      >
        <h3 className="min-w-0 text-xl text-ink">{event.title}</h3>
        {date ? <p className="mt-2">{date}</p> : null}
        {time ? <p>{time}</p> : null}
        {price ? <p className={date || time ? undefined : "mt-2"}>{price}</p> : null}
      </Link>
    )
  }
  const place = event.locationText || event.streetName
  const price = formatRubles(event.price)
  const tone = eventTone(event.accent)
  return (
    <article className="event-glass flex h-full w-full min-w-0 flex-col p-5" style={{ borderColor: tone.line, background: tone.wash }}>
      {event.coverUrl ? (
        <img src={event.coverUrl} alt="" className="mb-4 aspect-[16/9] w-full rounded-lg object-cover" />
      ) : null}
      <h3 className="min-w-0 text-xl text-ink">{event.title}</h3>
      {formatEventWhen(event) ? <p className="mt-2 font-medium text-spruce">{formatEventWhen(event)}</p> : null}
      {price ? <p className="mt-1">{price}</p> : null}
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
