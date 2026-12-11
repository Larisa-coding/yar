import { CalendarDays } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import type { EventCard } from "../../domain/models"
import { buildMonthGrid, weekdayLabels } from "../../lib/calendar"
import { addMonths, currentMonthInIrkutsk, eventHasPassed, formatCivilDate, formatEventWhen, formatMonthTitle, irkutskToday } from "../../lib/time"
import { listShownEvents } from "../../services/eventService"
import { useAuth } from "../../state/AuthProvider"

export const CalendarDock = () => {
  const { profile } = useAuth()
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(currentMonthInIrkutsk)
  const [events, setEvents] = useState<EventCard[]>([])
  const [message, setMessage] = useState("")
  const [selected, setSelected] = useState(irkutskToday())
  const today = irkutskToday()

  useEffect(() => {
    const openCalendar = () => setOpen(true)
    window.addEventListener("sy-calendar", openCalendar)
    return () => window.removeEventListener("sy-calendar", openCalendar)
  }, [])

  useEffect(() => {
    if (!open) return
    void listShownEvents(profile?.id).then((result) => {
      if (result.ok) {
        setEvents(result.data)
        setMessage("")
      } else {
        setMessage(result.message)
      }
    })
  }, [open, profile?.id])

  const cells = useMemo(() => buildMonthGrid(cursor.year, cursor.month), [cursor])
  const dated = events.filter(
    (event) =>
      (event.status === "published" || event.status === "pending") &&
      event.dateIsConfirmed &&
      event.eventDate &&
      !eventHasPassed(event)
  )
  const upcoming = dated.filter((event) => (event.eventDate ?? "") >= today)
  const dayEvents = dated.filter((event) => event.eventDate === selected)
  const marks = new Set(dated.map((event) => event.eventDate))

  return (
    <>
      <button
        type="button"
        className="fixed bottom-6 right-6 z-30 hidden h-16 w-16 place-items-center rounded-full bg-pine text-milk shadow-soft md:grid"
        aria-label="Открыть календарь"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <CalendarDays aria-hidden />
      </button>
      {open ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center p-3 md:items-end md:justify-end md:p-6">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Закрыть календарь" onClick={() => setOpen(false)} />
          <section className="plaque relative z-10 max-h-[52vh] w-full max-w-[17.5rem] overflow-auto p-3" aria-label="Календарь событий">
            <div className="flex items-center justify-between gap-1">
              <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 text-sm" aria-label="Предыдущий месяц" onClick={() => setCursor((value) => addMonths(value.year, value.month, -1))}>
                ←
              </button>
              <h2 className="text-lg text-pine">{formatMonthTitle(cursor.year, cursor.month)}</h2>
              <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 text-sm" aria-label="Следующий месяц" onClick={() => setCursor((value) => addMonths(value.year, value.month, 1))}>
                →
              </button>
            </div>
            <p className="mt-1 text-sm text-ink/70">Даты по времени Иркутска.</p>
            {message ? <p className="mt-2 text-sm text-clay">{message}</p> : null}
            <div className="mt-2 grid grid-cols-7 gap-0.5 text-center">
              {weekdayLabels.map((label) => (
                <span key={label} className="text-xs font-medium text-ink/60">
                  {label}
                </span>
              ))}
              {cells.map((cell) => {
                const has = marks.has(cell.date)
                const active = cell.date === selected
                return (
                  <button
                    key={`${cell.date}-${cell.inMonth}`}
                    type="button"
                    className={`min-h-8 rounded-lg border text-sm ${active ? "border-pine bg-pine text-milk" : has ? "border-[#d5e4cf] bg-[#8fa894] text-[#102018]" : "border-line/10 glass"} ${cell.inMonth ? "" : "opacity-40"}`}
                    onClick={() => setSelected(cell.date)}
                  >
                    {Number(cell.date.slice(8))}
                  </button>
                )
              })}
            </div>
            <div className="mt-2 space-y-1 text-sm">
              <h3 className="font-medium">{formatCivilDate(selected)}</h3>
              {dayEvents.length === 0 ? <p>В этот день пока ничего не запланировано.</p> : null}
              {dayEvents.map((event) => (
                <Link key={event.id} to={`/events/${event.id}`} className="block plaque p-3" onClick={() => setOpen(false)}>
                  <span className="font-medium">{event.title}</span>
                  {formatEventWhen(event) ? <span className="mt-1 block">{formatEventWhen(event)}</span> : null}
                </Link>
              ))}
            </div>
            <div className="mt-2 text-sm">
              <h3 className="font-medium">Ближайшие</h3>
              {upcoming.length === 0 ? <p className="mt-1">Пока нет событий с датой.</p> : null}
              <ul className="mt-2 space-y-2">
                {upcoming.slice(0, 3).map((event) => (
                  <li key={event.id}>
                    <Link to={`/events/${event.id}`} className="font-medium text-spruce" onClick={() => setOpen(false)}>
                      {event.title}
                    </Link>
                    {formatEventWhen(event) ? <span className="block">{formatEventWhen(event)}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      ) : null}
    </>
  )
}
