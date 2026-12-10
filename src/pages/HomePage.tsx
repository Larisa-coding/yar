import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { demoExamples } from "../content/demoExamples"
import { SalonCover, SalonMark } from "../components/layout/SalonCover"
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
    <div className="flex w-full min-w-0 flex-col gap-12">
      <section
        className="relative left-1/2 -mt-8 min-h-[calc(100svh-11rem)] w-screen max-w-[100vw] -translate-x-1/2 md:-mt-10 md:min-h-[calc(100svh-8rem)]"
        aria-label="Главный экран"
      >
        <SalonCover />
        <div className="relative z-10 flex min-h-[calc(100svh-11rem)] flex-col items-center justify-center gap-6 px-4 py-16 md:min-h-[calc(100svh-8rem)]">
          <SalonMark />
          <p className="text-center text-xs font-medium uppercase tracking-[0.38em] text-pine">{settings.heroTitle}</p>
          <h1 className="plaque w-full max-w-lg px-5 py-5 text-center text-lg font-normal leading-snug text-ink md:px-8 md:py-6 md:text-xl">
            {settings.heroPhrase}
          </h1>
          <p className="max-w-md text-center text-base leading-relaxed text-muted">{settings.heroSubtitle}</p>
          <ProposeButton />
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
          <h2 className="text-2xl">Учебные примеры</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {demoExamples.map((example) => (
              <article key={example.id} className="plaque border-dashed p-5 text-left">
                <p className="font-medium text-spruce">Пример, не публикация</p>
                <h3 className="mt-2 text-xl">{example.title}</h3>
                <p className="mt-2">{example.when}</p>
                <p>{example.place}</p>
                <p className="mt-2">{example.summary}</p>
                <p className="mt-2 font-medium">{example.people}</p>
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
    className="inline-flex min-h-[4.5rem] w-full max-w-lg items-center justify-center gap-3 rounded-2xl border border-white/25 bg-pine px-6 text-lg font-medium text-milk shadow-soft"
    aria-label="Предложить событие"
  >
    <span className="text-3xl font-light leading-none" aria-hidden>
      +
    </span>
    <span>Предложить событие</span>
  </Link>
)
