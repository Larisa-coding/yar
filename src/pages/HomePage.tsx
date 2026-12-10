import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { demoExamples } from "../content/demoExamples"
import { Grain } from "../components/layout/Grain"
import { VillageArt } from "../components/layout/VillageArt"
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
    <div className="flex w-full min-w-0 flex-col gap-10">
      <section
        className="relative left-1/2 -mt-4 min-h-[calc(100svh-12.5rem)] w-screen max-w-[100vw] -translate-x-1/2 md:min-h-[calc(100svh-8.5rem)]"
        aria-label="Главный экран"
      >
        <div className="absolute inset-0 overflow-hidden">
          <VillageArt cover />
          <Grain fixed={false} />
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-[8%] top-[18%] h-64 w-64 rounded-full bg-white/50 blur-3xl motion-safe:animate-breathe" />
          <div className="absolute right-[6%] top-[28%] h-40 w-40 rounded-full bg-sage/30 blur-2xl motion-safe:animate-drift" />
        </div>
        <div className="relative z-10 flex min-h-[calc(100svh-12.5rem)] flex-col items-center justify-start px-4 pb-28 pt-1 md:min-h-[calc(100svh-8.5rem)] md:justify-center md:py-6">
          <div className="w-full max-w-xl rounded-[32px] border border-white/80 bg-milk/55 px-4 py-3 text-center text-ink shadow-[0_24px_60px_rgba(78,91,63,0.1)] backdrop-blur-md md:px-10 md:py-5">
            <p className="text-pretty text-base leading-snug text-muted">{settings.heroPhrase}</p>
            <h1 className="mt-1 text-[1.85rem] leading-[1.25] md:text-[2.9rem] md:leading-[1.2]">{settings.heroTitle}</h1>
            <h2 className="mt-1 text-[1.28rem] leading-snug md:text-[2rem]">{settings.welcomeTitle}</h2>
            <div className="flex justify-center py-1.5 md:py-2">
              <ProposeButton />
            </div>
            <p className="mx-auto max-w-prose text-pretty text-base leading-snug md:text-lg">{settings.welcomeText}</p>
            {visible.length === 0 ? (
              <p className="mx-auto mt-1 max-w-[11rem] text-pretty text-base leading-snug md:mt-2 md:max-w-prose md:text-lg">
                Пока новых событий нет. Может быть, именно ты организуешь первую встречу?
              </p>
            ) : null}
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
      ) : null}

      {demoExamplesEnabled ? (
        <section aria-label="Учебные примеры" className="w-full space-y-3 text-center">
          <h2 className="text-2xl">Учебные примеры</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {demoExamples.map((example) => (
              <article key={example.id} className="glass border-2 border-dashed border-gold p-5 text-left">
                <p className="font-bold text-clay">Пример, не публикация</p>
                <h3 className="mt-2 text-xl">{example.title}</h3>
                <p className="mt-2">{example.when}</p>
                <p>{example.place}</p>
                <p className="mt-2">{example.summary}</p>
                <p className="mt-2 font-semibold">{example.people}</p>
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
    className="flex h-[128px] w-[128px] shrink-0 flex-col items-center justify-center rounded-full border border-white/85 bg-white/35 px-3 text-center text-pine shadow-[0_18px_40px_rgba(78,91,63,0.16)] backdrop-blur-2xl transition duration-300 hover:-translate-y-1 hover:bg-white/55 md:h-[176px] md:w-[176px]"
    aria-label="Предложить событие"
  >
    <span className="font-display text-5xl leading-none md:text-6xl">+</span>
    <span className="mt-1 max-w-[9rem] text-sm font-bold leading-tight md:max-w-[11rem] md:text-base">Предложить событие</span>
  </Link>
)
