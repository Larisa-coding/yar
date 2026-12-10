import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { demoExamples } from "../content/demoExamples"
import { SalonCover } from "../components/layout/SalonCover"
import { EventCardView } from "../components/events/EventCardView"
import { Notice } from "../components/ui/Notice"
import type { EventCard } from "../domain/models"
import { demoExamplesEnabled } from "../lib/env"
import { irkutskToday } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { listPublicEvents } from "../services/eventService"
import { useSettings } from "../state/SettingsProvider"

export const HomePage = () => {
  usePageTitle("Главная")
  const { settings } = useSettings()
  const [events, setEvents] = useState<EventCard[]>([])
  const [message, setMessage] = useState("")

  useEffect(() => {
    void listPublicEvents().then((result) => {
      if (result.ok) setEvents(result.data)
      else setMessage(result.message)
    })
  }, [])

  const today = irkutskToday()
  const visible = events.filter((event) => {
    if (event.status !== "published") return false
    if (!event.eventDate || !event.dateIsConfirmed) return true
    return event.eventDate >= today
  })

  return (
    <div className="flex w-full min-w-0 flex-col gap-14">
      <section
        className="relative left-1/2 -mt-8 min-h-[calc(100svh-11rem)] w-screen max-w-[100vw] -translate-x-1/2 md:-mt-10 md:min-h-[calc(100svh-8rem)]"
        aria-label="Главный экран"
      >
        <SalonCover />
        <div className="relative z-10 flex min-h-[calc(100svh-11rem)] flex-col items-center justify-center px-5 py-16 text-center md:min-h-[calc(100svh-8rem)]">
          <p className="text-xs font-medium uppercase tracking-[0.42em] text-muted">Посёлок</p>
          <h1 className="mt-4 max-w-5xl text-balance text-[clamp(3.1rem,11vw,7.25rem)] font-medium leading-[0.9] text-ink">
            {settings.heroTitle}
          </h1>
          <div className="mt-6 h-px w-20 bg-line/30" />
          <p className="plaque mt-6 w-full max-w-xl px-6 py-5 text-lg font-sans leading-snug text-ink md:text-xl">
            {settings.heroPhrase}
          </p>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted">{settings.heroSubtitle}</p>
          <ProposeButton />
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Link to="/map" className="chip">
              Карта жителей
            </Link>
            <Link to="/events" className="chip">
              События
            </Link>
          </div>
        </div>
      </section>

      {message ? <Notice tone="bad">{message}</Notice> : null}

      {visible.length > 0 ? (
        <section aria-label="События посёлка" className="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((event) => (
            <EventCardView key={event.id} event={event} />
          ))}
        </section>
      ) : (
        <div className="plaque mx-auto w-full max-w-xl px-6 py-8 text-center">
          <p className="text-lg leading-relaxed">
            Пока новых событий нет. Может быть, именно ты организуешь первую встречу?
          </p>
        </div>
      )}

      {demoExamplesEnabled ? (
        <section aria-label="Учебные примеры" className="w-full space-y-4">
          <h2 className="text-4xl">Учебные примеры</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {demoExamples.map((example) => (
              <article key={example.id} className="plaque p-5 text-left">
                <p className="font-sans text-sm font-medium uppercase tracking-[0.18em] text-spruce">Пример, не публикация</p>
                <h3 className="mt-2 text-3xl">{example.title}</h3>
                <p className="mt-2 font-sans">{example.when}</p>
                <p className="font-sans">{example.place}</p>
                <p className="mt-2 font-sans">{example.summary}</p>
                <p className="mt-2 font-sans font-medium">{example.people}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

const ProposeButton = () => (
  <Link
    to="/events/new"
    className="mt-8 inline-flex min-h-[4.5rem] w-full max-w-xl items-center justify-center rounded-full bg-pine px-8 text-lg font-medium text-milk"
    aria-label="Предложить событие"
  >
    Предложить событие
  </Link>
)
