import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { Notice } from "../components/ui/Notice"
import type { EventCard, Favorite, ListingCard } from "../domain/models"
import { formatEventWhen } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { listEventsByIds, listPublicEvents } from "../services/eventService"
import { listFavorites } from "../services/favoriteService"
import { listListingsByIds } from "../services/listingService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"

export const AboutPage = () => {
  usePageTitle("О проекте")
  return (
    <div className="plaque mx-auto max-w-3xl space-y-4 p-5">
      <h1 className="text-4xl text-pine">О проекте</h1>
      <p className="text-lg leading-relaxed">Посёлок «Светлый Яр», Голоустненский тракт, 25-й километр.</p>
      <p className="text-lg">Мы живём рядом. Давайте знакомиться.</p>
      <p className="text-lg">
        Почта:{" "}
        <a className="font-medium text-spruce underline underline-offset-4" href="mailto:larisamalioris@gmail.com">
          larisamalioris@gmail.com
        </a>
      </p>
      <Link to="/rules" className="font-medium text-spruce">Правила сообщества</Link>
    </div>
  )
}

export const RulesPage = () => {
  usePageTitle("Правила")
  const { settings } = useSettings()
  return (
    <div className="plaque mx-auto max-w-3xl space-y-4 p-5">
      <h1 className="text-4xl text-pine">Правила сообщества</h1>
      <ol className="list-decimal space-y-3 pl-6 text-lg">
        {settings.rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ol>
    </div>
  )
}

const helpWords = ["помощ", "нужн", "выруч"]

export const HelpPage = () => {
  usePageTitle("Где нужна помощь")
  const { settings } = useSettings()
  const [events, setEvents] = useState<EventCard[]>([])
  const [message, setMessage] = useState("")
  useEffect(() => {
    void listPublicEvents().then((result) => {
      if (!result.ok) {
        setMessage(result.message)
        return
      }
      setEvents(
        result.data.filter((event) => {
          const text = `${event.title} ${event.description} ${event.locationText}`.toLowerCase()
          return event.category === "help" || helpWords.some((word) => text.includes(word))
        })
      )
    })
  }, [])
  if (!settings.sections.help) return <Notice>Раздел помощи выключен.</Notice>
  return (
    <div className="space-y-4">
      <h1 className="text-4xl text-pine">Где нужна помощь</h1>
      <Link to="/events/new?help=1" className="inline-flex min-h-14 items-center rounded-full bg-pine px-5 font-medium text-milk">
        Написать
      </Link>
      {message ? <Notice tone="bad">{message}</Notice> : null}
      {events.length === 0 ? <p>Пока тихо.</p> : null}
      <ul className="space-y-3">
        {events.map((event) => (
          <li key={event.id} className="plaque p-4">
            <Link to={`/events/${event.id}`} className="text-xl font-medium text-spruce">{event.title}</Link>
            {event.description ? <p>{event.description}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

export const FavoritesPage = () => {
  usePageTitle("Избранное")
  const { profile } = useAuth()
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [events, setEvents] = useState<EventCard[]>([])
  const [listings, setListings] = useState<ListingCard[]>([])
  const [message, setMessage] = useState("")

  useEffect(() => {
    if (!profile) return
    void listFavorites(profile.id).then(async (result) => {
      if (!result.ok) {
        setMessage(result.message)
        return
      }
      setFavorites(result.data)
      const eventIds = result.data.filter((item) => item.targetType === "event").map((item) => item.targetId)
      const listingIds = result.data.filter((item) => item.targetType === "listing").map((item) => item.targetId)
      const [eventResult, listingResult] = await Promise.all([listEventsByIds(eventIds), listListingsByIds(listingIds)])
      if (eventResult.ok) setEvents(eventResult.data)
      else setMessage(eventResult.message)
      if (listingResult.ok) setListings(listingResult.data)
      else setMessage(listingResult.message)
    })
  }, [profile])

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <h1 className="text-4xl text-pine">Избранное</h1>
        <div className="glass-card space-y-3 p-4">
          <p>Избранное хранится в базе. Сейчас вы не вошли, отметка не сохранена.</p>
          <Link to="/auth" className="inline-block font-medium text-spruce">Войти</Link>
        </div>
      </div>
    )
  }
  const eventMarks = favorites.filter((item) => item.targetType === "event")
  const listingMarks = favorites.filter((item) => item.targetType === "listing")
  return (
    <div className="mx-auto max-w-xl space-y-8">
      <h1 className="text-4xl text-pine">Избранное</h1>
      {message ? <Notice>{message}</Notice> : null}
      <section className="space-y-3" aria-label="Сохранённые события">
        <h2 className="text-lg font-medium">События</h2>
        {eventMarks.length === 0 ? <p className="glass-card p-4 text-sm">Сохранённых событий нет.</p> : null}
        <ul className="space-y-3">
          {eventMarks.map((mark) => {
            const event = events.find((item) => item.id === mark.targetId)
            const when = event ? formatEventWhen(event) : ""
            const place = event ? event.locationText || event.streetName : ""
            return (
              <li key={mark.id}>
                <article className="glass-card p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-spruce">Событие</p>
                  {event ? (
                    <>
                      <Link to={`/events/${event.id}`} className="mt-2 block text-xl font-medium text-ink">{event.title}</Link>
                      {when ? <p className="mt-2 text-sm"><span className="text-muted">Когда. </span>{when}</p> : null}
                      {place ? <p className="mt-1 text-sm"><span className="text-muted">Где. </span>{place}</p> : null}
                    </>
                  ) : (
                    <p className="mt-2">Этой записи уже нет.</p>
                  )}
                </article>
              </li>
            )
          })}
        </ul>
      </section>
      <section className="space-y-3" aria-label="Сохранённые объявления">
        <h2 className="text-lg font-medium">Объявления</h2>
        {listingMarks.length === 0 ? <p className="glass-card p-4 text-sm">Сохранённых объявлений нет.</p> : null}
        <ul className="space-y-3">
          {listingMarks.map((mark) => {
            const item = listings.find((entry) => entry.id === mark.targetId)
            return (
              <li key={mark.id}>
                <article className="glass-card p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-spruce">Объявление</p>
                  {item ? (
                    <>
                      <p className="mt-2 text-xl font-medium">{item.title}</p>
                      {item.price !== null ? <p className="mt-2 text-sm"><span className="text-muted">Цена. </span>{item.price} ₽</p> : null}
                      {item.authorName ? <p className="mt-1 text-sm"><span className="text-muted">Кто. </span>{item.authorName}</p> : null}
                    </>
                  ) : (
                    <p className="mt-2">Этого объявления уже нет в ленте.</p>
                  )}
                </article>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

export const NotFoundPage = () => {
  usePageTitle("Страница не найдена")
  return (
    <div className="plaque space-y-3 p-5">
      <h1 className="text-4xl text-pine">Такой страницы нет</h1>
      <Link to="/" className="font-medium text-spruce">На главную</Link>
    </div>
  )
}
