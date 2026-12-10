import { Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { demoExamples } from "../content/demoExamples"
import { VillageArt } from "../components/layout/VillageArt"
import { EventCardView } from "../components/events/EventCardView"
import { EmptyState } from "../components/ui/EmptyState"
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
  const left = visible.filter((_, index) => index % 2 === 0)
  const right = visible.filter((_, index) => index % 2 === 1)

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col items-center gap-8">
      <section className="grid w-full min-w-0 items-center gap-6 lg:grid-cols-2">
        <div className="order-2 w-full text-center lg:order-1 lg:text-left">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">{settings.heroPhrase}</p>
          <h1 className="mt-2 text-4xl text-ink lg:text-6xl">{settings.heroTitle}</h1>
          <p className="mt-3 font-editorial text-xl lg:text-2xl">{settings.heroSubtitle}</p>
          <div className="mt-6 hidden lg:block">
            <WelcomeCopy
              title={settings.welcomeTitle}
              text={settings.welcomeText}
              winter={season === "winter"}
              onToggle={() => setChoice(season === "winter" ? "summer" : "winter")}
            />
          </div>
        </div>
        <div className="order-1 w-full min-w-0 lg:order-2">
          <VillageArt winter={season === "winter"} />
        </div>
      </section>

      {message ? <Notice tone="bad">{message}</Notice> : null}

      <section aria-label="События посёлка" className="w-full min-w-0">
        {visible.length === 0 ? (
          <div className="flex w-full flex-col items-center gap-6">
            <ProposeButton />
            <EmptyState
              title="Пока новых событий нет"
              text="Может быть, именно ты организуешь первую встречу?"
              action={
                <Link to="/events/new" className="inline-flex min-h-12 items-center bg-spruce px-5 font-semibold tracking-tight text-white">
                  Предложить событие
                </Link>
              }
            />
          </div>
        ) : (
          <div className="grid w-full min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div className="hidden min-w-0 flex-col gap-4 lg:flex">
              {left.map((event) => (
                <EventCardView key={event.id} event={event} />
              ))}
            </div>
            <div className="flex justify-center">
              <ProposeButton />
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              <div className="flex flex-col gap-4 lg:hidden">
                {visible.map((event) => (
                  <EventCardView key={event.id} event={event} />
                ))}
              </div>
              <div className="hidden flex-col gap-4 lg:flex">
                {right.map((event) => (
                  <EventCardView key={event.id} event={event} />
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="w-full space-y-4 text-center lg:hidden">
        <WelcomeCopy
          title={settings.welcomeTitle}
          text={settings.welcomeText}
          winter={season === "winter"}
          onToggle={() => setChoice(season === "winter" ? "summer" : "winter")}
        />
      </section>

      {demoExamplesEnabled ? (
        <section aria-label="Учебные примеры" className="w-full space-y-3 text-center">
          <h2 className="text-2xl font-extrabold">Учебные примеры</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {demoExamples.map((example) => (
              <article key={example.id} className="rounded-3xl border-2 border-dashed border-gold bg-white p-5">
                <p className="font-bold text-clay">Пример, не публикация</p>
                <h3 className="mt-2 text-xl font-extrabold">{example.title}</h3>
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

const WelcomeCopy = ({
  title,
  text,
  winter,
  onToggle
}: {
  title: string
  text: string
  winter: boolean
  onToggle: () => void
}) => (
  <>
    <h2 className="text-2xl lg:text-3xl">{title}</h2>
    <p className="mx-auto mt-3 max-w-2xl font-editorial text-lg leading-relaxed lg:mx-0">{text}</p>
    <button type="button" className="mt-5 font-bold text-spruce underline" onClick={onToggle}>
      {winter ? "Убрать снег на этом устройстве" : "Вернуть новогоднее оформление"}
    </button>
  </>
)

const ProposeButton = () => (
  <Link
    to="/events/new"
    className="mx-auto flex h-[168px] w-[168px] shrink-0 flex-col items-center justify-center rounded-full border border-white/80 bg-white/40 px-5 text-center text-ink shadow-[0_10px_36px_rgba(20,19,17,0.08)] backdrop-blur-md transition duration-200 hover:bg-white/60 md:h-[200px] md:w-[200px]"
    aria-label="Предложить событие"
  >
    <span className="font-display text-5xl leading-none">+</span>
    <span className="mt-2 text-sm font-semibold leading-tight tracking-tight">Предложить событие</span>
  </Link>
)
