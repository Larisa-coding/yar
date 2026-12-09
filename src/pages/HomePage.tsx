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
    <div className="flex flex-col gap-8">
      <section className="order-1 grid items-center gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="font-bold text-spruce lg:text-lg">{settings.heroPhrase}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-wide text-spruce lg:mt-2 lg:text-6xl">{settings.heroTitle}</h1>
          <p className="mt-2 text-lg font-bold lg:mt-3 lg:text-2xl">{settings.heroSubtitle}</p>
          <div className="mt-6 hidden lg:block">
            <WelcomeCopy
              title={settings.welcomeTitle}
              text={settings.welcomeText}
              winter={season === "winter"}
              onToggle={() => setChoice(season === "winter" ? "summer" : "winter")}
            />
          </div>
        </div>
        <div className="hidden lg:block">
          <VillageArt winter={season === "winter"} />
        </div>
      </section>

      {message ? (
        <div className="order-2">
          <Notice tone="bad">{message}</Notice>
        </div>
      ) : null}

      <section aria-label="События посёлка" className="order-3">
        {visible.length === 0 ? (
          <div className="space-y-6">
            <div className="flex justify-center">
              <ProposeButton />
            </div>
            <EmptyState
              title="Пока новых событий нет"
              text="Может быть, именно ты организуешь первую встречу?"
              action={
                <Link to="/events/new" className="inline-flex min-h-12 items-center rounded-full bg-spruce px-5 font-bold text-white">
                  Предложить событие
                </Link>
              }
            />
          </div>
        ) : (
          <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_170px_minmax(0,1fr)]">
            <div className="order-2 hidden flex-col gap-4 lg:order-none lg:flex">
              {left.map((event) => (
                <EventCardView key={event.id} event={event} />
              ))}
            </div>
            <div className="order-1 flex justify-center lg:order-none">
              <ProposeButton />
            </div>
            <div className="order-3 flex flex-col gap-4 lg:order-none">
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

      <section className="order-4 space-y-4 lg:hidden">
        <WelcomeCopy
          title={settings.welcomeTitle}
          text={settings.welcomeText}
          winter={season === "winter"}
          onToggle={() => setChoice(season === "winter" ? "summer" : "winter")}
        />
        <VillageArt winter={season === "winter"} />
      </section>

      {demoExamplesEnabled ? (
        <section aria-label="Учебные примеры" className="order-5 space-y-3">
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
    <h2 className="text-2xl font-extrabold lg:text-3xl">{title}</h2>
    <p className="mt-3 max-w-2xl text-lg leading-relaxed">{text}</p>
    <button type="button" className="mt-5 font-bold text-spruce underline" onClick={onToggle}>
      {winter ? "Убрать снег на этом устройстве" : "Вернуть новогоднее оформление"}
    </button>
  </>
)

const ProposeButton = () => (
  <Link
    to="/events/new"
    className="flex h-[120px] w-[120px] flex-col items-center justify-center rounded-full bg-spruce px-3 text-center text-white shadow-soft transition duration-200 hover:scale-105 hover:shadow-glow md:h-[152px] md:w-[152px]"
    aria-label="Предложить событие"
  >
    <span className="text-5xl leading-none">+</span>
    <span className="mt-1 text-sm font-bold leading-tight">Предложить событие</span>
  </Link>
)
