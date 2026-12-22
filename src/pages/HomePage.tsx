import { Link } from "react-router-dom"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { demoExamples } from "../content/demoExamples"
import { EventCardView } from "../components/events/EventCardView"
import { Notice } from "../components/ui/Notice"
import type { EventCard } from "../domain/models"
import { demoExamplesEnabled } from "../lib/env"
import { eventHasPassed, formatCivilDate } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { listShownEvents } from "../services/eventService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"

export const HomePage = () => {
  usePageTitle("Главная")
  const { settings } = useSettings()
  const { profile } = useAuth()
  const [events, setEvents] = useState<EventCard[]>([])
  const [message, setMessage] = useState("")

  useEffect(() => {
    void listShownEvents(profile?.id).then((result) => {
      if (result.ok) {
        setEvents(result.data)
        setMessage("")
      } else setMessage(result.message)
    })
  }, [profile?.id])

  const visible = events.filter((event) => {
    if (event.status !== "published" && event.status !== "pending") return false
    return !eventHasPassed(event)
  })

  return (
    <div className="flex w-full min-w-0 flex-col">
      <CoverFilm />
      <section
        className="relative z-10 flex min-h-[calc(100svh-13rem)] flex-col items-center justify-center gap-5 py-4 pb-6 md:min-h-[calc(100svh-9.5rem)]"
        aria-label="Главный экран"
      >
        <div className="cover-glass w-full max-w-xl px-5 py-4 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.38em] text-[#3d5248]">Посёлок</p>
          <h1 className="mt-2 text-balance pb-1 text-[clamp(2.35rem,8vw,4.25rem)] font-medium leading-[1.15] text-[#14241c]">
            {settings.heroTitle}
          </h1>
          <p className="mt-3 text-lg font-sans font-normal leading-snug text-[#1c2e26] md:text-xl">{settings.heroPhrase}</p>
          <p className="mt-2 text-sm leading-snug text-[#3d5248]">Наши соседи, наши события, наша жизнь</p>
          <p className="mt-1 text-xs leading-snug text-[#3d5248]">Не стесняйтесь добавлять свои события.</p>
        </div>
        <BubbleStage events={visible} />
      </section>

      <div className="relative z-10 w-full min-w-0 pb-8 pt-16">
        <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-14 md:max-w-none">
          {message ? <Notice tone="bad">{message}</Notice> : null}

          {visible.length > 0 ? (
            <section aria-label="События посёлка" className={eventsPlaqueClass}>
              <div className="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
                {visible.map((event) => (
                  <EventCardView key={event.id} event={event} home />
                ))}
              </div>
            </section>
          ) : (
            <section aria-label="События посёлка" className={`${eventsPlaqueClass} text-center`}>
              <p className="text-lg leading-relaxed">
                Пока новых событий нет. Может быть, именно ты организуешь первую встречу?
              </p>
            </section>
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
      </div>
    </div>
  )
}

const eventsPlaqueClass =
  "plaque home-events -mx-5 w-[calc(100%+2.5rem)] min-w-0 rounded-b-none p-4 md:-mx-10 md:w-[calc(100%+5rem)] md:rounded-b-[22px] md:p-7"

const CoverFilm = () => {
  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const start = () => {
      void video.play().catch(() => undefined)
    }
    start()
    video.addEventListener("loadeddata", start)
    return () => video.removeEventListener("loadeddata", start)
  }, [])
  if (typeof document === "undefined") return null
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      <img src="/cover/home.jpg" alt="" className="cover-film absolute inset-0 h-full w-full object-cover" />
      <video
        ref={videoRef}
        className="cover-film absolute inset-0 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster="/cover/home.jpg"
        src="/cover/home.mp4?v=5"
      />
    </div>,
    document.body,
  )
}

const BubbleStage = ({ events }: { events: EventCard[] }) => (
  <div className="bubble-stage relative mx-auto w-full max-w-3xl">
    <Link to="/events/new" className="glass-orb" aria-label="Предложить событие">
      Предложить событие
    </Link>
    {events.map((event, index) => {
      const turn = -Math.PI / 2 + (index * 2 * Math.PI) / events.length
      const date = event.dateIsConfirmed && event.eventDate ? formatCivilDate(event.eventDate) : "Дата уточняется"
      const time = event.eventTime ? `${event.eventTime.slice(0, 5)} Иркутск` : "Время не указано"
      return (
        <Link
          key={event.id}
          to={`/events/${event.id}`}
          className="event-bubble"
          style={{
            ["--dx" as string]: Math.cos(turn).toFixed(4),
            ["--dy" as string]: Math.sin(turn).toFixed(4),
            ["--drift-x" as string]: `${Math.cos(turn + 1) * 6}px`,
            ["--drift-y" as string]: `${Math.sin(turn) * 6}px`,
            animationDelay: `${index * -1.15}s`
          }}
          aria-label={`${event.title}. ${date}. ${time}`}
        >
          <span className="line-clamp-2 font-medium leading-tight">{event.title}</span>
          <span className="mt-1 leading-tight">{date}</span>
          <span className="leading-tight">{time}</span>
        </Link>
      )
    })}
  </div>
)
