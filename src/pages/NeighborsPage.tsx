import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { EmptyState } from "../components/ui/EmptyState"
import { Notice } from "../components/ui/Notice"
import type { PublicNeighbor } from "../domain/models"
import { usePageTitle } from "../lib/usePageTitle"
import { matchesNeighborFilter } from "../lib/neighborMatch"
import { loadNeighbors } from "../services/profileService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"

export const NeighborBrowser = ({ title, intro }: { title: string; intro: string }) => {
  usePageTitle(title)
  const { signedIn, profile } = useAuth()
  const { settings } = useSettings()
  const [people, setPeople] = useState<PublicNeighbor[]>([])
  const [message, setMessage] = useState("")
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("")

  useEffect(() => {
    void loadNeighbors().then((result) => {
      if (result.ok) setPeople(result.data)
      else setMessage(result.message)
    })
  }, [])

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return people.filter((person) => {
      const textOk = !needle || person.searchText.toLowerCase().includes(needle)
      const filterOk = !filter || matchesNeighborFilter(person, filter)
      return textOk && filterOk
    })
  }, [people, query, filter])

  return (
    <div className="space-y-5">
      <h1 className="text-4xl text-pine">{title}</h1>
      <p className="max-w-3xl text-lg leading-relaxed">{intro}</p>
      <label className="block font-medium">
        Поиск
        <input className="mt-2 min-h-14 w-full rounded-xl border border-line/15 glass px-4" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`chip ${filter === "" ? "bg-pine text-milk" : "glass"}`} onClick={() => setFilter("")}>
          Все
        </button>
        {settings.neighborFilters.map((item) => (
          <button key={item} type="button" className={`chip ${filter === item ? "bg-pine text-milk" : "glass"}`} onClick={() => setFilter(item)}>
            {item}
          </button>
        ))}
      </div>
      {message ? <Notice tone="bad">{message}</Notice> : null}
      {shown.length === 0 ? (
        <EmptyState title="Пока никого не видно" text="Карточки появляются, когда сосед сам согласился их показать. Детские анкеты мы не собираем." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((person) => (
            <article key={person.id} id={person.id} className="glass-card p-5">
              <div className="flex items-center gap-3">
                {person.avatarUrl ? <img src={person.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-full bg-sage font-medium">Яр</span>}
                <div>
                  <h2 className="text-2xl font-medium">{person.displayName}</h2>
                </div>
              </div>
              {person.about || person.occupation ? <p className="mt-3">{person.about || person.occupation}</p> : null}
              {person.contactMethods ? <p className="mt-2">Связь: {person.contactMethods}</p> : null}
              {person.openToChat && profile?.id !== person.id ? (
                <Link to={signedIn ? `/chats/${person.id}` : "/auth"} data-haptic className="mt-3 inline-flex min-h-11 items-center font-medium text-spruce">
                  Написать
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export const NeighborsPage = () => {
  const { signedIn, profile } = useAuth()
  const filled = Boolean(profile?.onboardingCompleted)
  return (
    <div className="space-y-5">
      {filled ? null : (
        <Link to={signedIn ? "/profile" : "/auth"} className="plaque block p-5 text-lg text-ink">
          Заполнить профиль
        </Link>
      )}
      <NeighborBrowser
        title="Наши соседи"
        intro="Здесь только те, кто сам открыл карточку. Телефон и номер дома в этот список не попадают."
      />
    </div>
  )
}

export const MeetPage = () => (
  <NeighborBrowser
    title="Познакомимся?"
    intro="Давайте знакомиться. Расскажите о себе в профиле, если хотите, чтобы соседи вас нашли. Про детей отдельные анкеты не ведём."
  />
)
