import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { Notice } from "../components/ui/Notice"
import { villageAddress, villageSourceNote } from "../content/villageGeo"
import type { EventCard, Favorite, ListingCard } from "../domain/models"
import { usePageTitle } from "../lib/usePageTitle"
import { listPublicEvents } from "../services/eventService"
import { listFavorites } from "../services/favoriteService"
import { listPublicListings } from "../services/listingService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"

export const AboutPage = () => {
  usePageTitle("О проекте")
  const { settings } = useSettings()
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-4xl font-extrabold text-spruce">О проекте</h1>
      <p className="text-lg leading-relaxed">{settings.aboutText}</p>
      <p className="text-lg">{villageAddress}</p>
      <p>Мы живём рядом. Давайте знакомиться.</p>
      <p>{villageSourceNote}</p>
      <Link to="/rules" className="font-bold text-spruce">Правила сообщества</Link>
    </div>
  )
}

export const RulesPage = () => {
  usePageTitle("Правила")
  const { settings } = useSettings()
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-4xl font-extrabold text-spruce">Правила сообщества</h1>
      <ol className="list-decimal space-y-3 pl-6 text-lg">
        {settings.rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ol>
    </div>
  )
}

export const HelpPage = () => {
  usePageTitle("Нужна помощь")
  const { settings } = useSettings()
  const [events, setEvents] = useState<EventCard[]>([])
  useEffect(() => {
    void listPublicEvents().then((result) => {
      if (result.ok) setEvents(result.data.filter((event) => event.category === "help" && event.status === "published"))
    })
  }, [])
  if (!settings.sections.help) return <Notice>Раздел помощи выключен.</Notice>
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-extrabold text-spruce">Нужна помощь</h1>
      <p>Это не отдельная доска, а события категории «Помощь и взаимовыручка». Данные детей не собираем.</p>
      <Link to="/events/new?category=help" className="inline-flex min-h-12 items-center rounded-full bg-spruce px-5 font-bold text-white">
        Попросить или предложить помощь
      </Link>
      {events.length === 0 ? <p>Таких событий пока нет.</p> : null}
      <ul className="space-y-3">
        {events.map((event) => (
          <li key={event.id}>
            <Link to={`/events/${event.id}`} className="text-xl font-bold text-spruce">{event.title}</Link>
            <p>{event.description}</p>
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
    void listFavorites(profile.id).then((result) => {
      if (result.ok) setFavorites(result.data)
      else setMessage(result.message)
    })
    void listPublicEvents().then((result) => {
      if (result.ok) setEvents(result.data)
    })
    void listPublicListings().then((result) => {
      if (result.ok) setListings(result.data)
    })
  }, [profile])

  if (!profile) {
    return <Notice>Избранное хранится в базе. Сейчас вы не вошли, отметка не сохранена. <Link to="/auth" className="font-bold">Войти</Link></Notice>
  }
  const eventMarks = favorites.filter((item) => item.targetType === "event")
  const listingMarks = favorites.filter((item) => item.targetType === "listing")
  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-extrabold text-spruce">Избранное</h1>
      {message ? <Notice>{message}</Notice> : null}
      <h2 className="text-2xl font-extrabold">События</h2>
      {eventMarks.length === 0 ? <p>Пусто.</p> : null}
      <ul>
        {eventMarks.map((mark) => {
          const event = events.find((item) => item.id === mark.targetId)
          return <li key={mark.id}>{event ? <Link to={`/events/${event.id}`}>{event.title}</Link> : "Событие скрыто или удалено"}</li>
        })}
      </ul>
      <h2 className="text-2xl font-extrabold">Объявления</h2>
      {listingMarks.length === 0 ? <p>Пусто.</p> : null}
      <ul>
        {listingMarks.map((mark) => {
          const item = listings.find((entry) => entry.id === mark.targetId)
          return <li key={mark.id}>{item ? item.title : "Объявление уже не в общей ленте"}</li>
        })}
      </ul>
    </div>
  )
}

export const NotFoundPage = () => {
  usePageTitle("Страница не найдена")
  return (
    <div className="space-y-3">
      <h1 className="text-4xl font-extrabold text-spruce">Такой страницы нет</h1>
      <Link to="/" className="font-bold text-spruce">На главную</Link>
    </div>
  )
}
