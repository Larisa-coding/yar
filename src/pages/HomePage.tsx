import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { demoExamples } from "../content/demoExamples"
import { VillageArt } from "../components/layout/VillageArt"
import { EventCardView } from "../components/events/EventCardView"
import { Notice } from "../components/ui/Notice"
import type { EventCard } from "../domain/models"
import { demoExamplesEnabled } from "../lib/env"
import { irkutskToday } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { listPublicEvents } from "../services/eventService"
import { useSeason } from "../state/SeasonProvider"
import { useSettings } from "../state/SettingsProvider"

export const HomePage = () => {
  usePageTitle("Главная")
  const { settings } = useSettings()
  const { season, setChoice } = useSeason()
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
          <VillageArt winter={season === "winter"} cover />
        </div>
        <div className="relative z-10 flex min-h-[calc(100svh-12.5rem)] flex-col items-center justify-center gap-3 px-4 pb-28 pt-4 md:min-h-[calc(100svh-8.5rem)] md:gap-5 md:py-8">
          <div className="w-full max-w-xl rounded-[20px] border border-white/90 bg-milk/95 px-5 py-4 text-center text-ink shadow-[0_16px_40px_rgba(78,91,63,0.16)] backdrop-blur-md md:py-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{settings.heroPhrase}</p>
            <h1 className="mt-1 text-[2.4rem] md:mt-2 md:text-6xl">{settings.heroTitle}</h1>
            <h2 className="mt-2 text-2xl md:text-4xl">{settings.welcomeTitle}</h2>
            <p className="mx-auto mt-2 line-clamp-2 max-w-md text-base leading-snug md:line-clamp-none md:text-lg md:leading-relaxed">{settings.welcomeText}</p>
            {visible.length === 0 ? (
              <p className="mx-auto mt-3 line-clamp-2 max-w-md text-base leading-snug">
                Пока новых событий нет. Может быть, именно ты организуешь первую встречу?
              </p>
            ) : null}
            <button
              type="button"
              className="mt-3 text-sm font-semibold text-spruce underline"
              onClick={() => setChoice(season === "winter" ? "summer" : "winter")}
            >
              {season === "winter" ? "Убрать снег на этом устройстве" : "Вернуть новогоднее оформление"}
            </button>
          </div>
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
      ) : null}

      {demoExamplesEnabled ? (
        <section aria-label="Учебные примеры" className="w-full space-y-3 text-center">
          <h2 className="text-2xl">Учебные примеры</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {demoExamples.map((example) => (
              <article key={example.id} className="border-2 border-dashed border-gold bg-white p-5 text-left">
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
  <span className="inline-flex motion-safe:animate-sway">
    <Link
      to="/events/new"
      className="mx-auto flex h-[140px] w-[140px] shrink-0 flex-col items-center justify-center rounded-full border border-white bg-milk/95 px-4 text-center text-pine shadow-[0_12px_32px_rgba(78,91,63,0.2)] backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-milk md:h-[176px] md:w-[176px]"
      aria-label="Предложить событие"
    >
      <span className="font-display text-5xl leading-none">+</span>
      <span className="mt-1 text-sm font-bold leading-tight">Предложить событие</span>
    </Link>
  </span>
)
