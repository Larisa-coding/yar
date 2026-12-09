import { useEffect, useMemo, useState } from "react"
import { EmptyState } from "../components/ui/EmptyState"
import { Notice } from "../components/ui/Notice"
import type { PublicNeighbor } from "../domain/models"
import { usePageTitle } from "../lib/usePageTitle"
import { loadNeighbors } from "../services/profileService"
import { useSettings } from "../state/SettingsProvider"

const words: Record<string, string[]> = {
  Творчество: ["твор"],
  Обучение: ["обуч", "урок", "репет"],
  Ремонт: ["ремонт"],
  Дети: ["дет"],
  Спорт: ["спорт", "прогул"],
  "Домашнее хозяйство": ["хозяй", "сад", "огород"],
  Услуги: ["услуг"]
}

const matchesFilter = (person: PublicNeighbor, filter: string) => {
  const haystack = person.searchText.toLowerCase()
  if (filter === "Другое") {
    return !Object.values(words).some((list) => list.some((word) => haystack.includes(word)))
  }
  return (words[filter] ?? [filter.toLowerCase()]).some((word) => haystack.includes(word))
}

export const NeighborBrowser = ({ title, intro }: { title: string; intro: string }) => {
  usePageTitle(title)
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
      const filterOk = !filter || matchesFilter(person, filter)
      return textOk && filterOk
    })
  }, [people, query, filter])

  return (
    <div className="space-y-5">
      <h1 className="text-4xl font-extrabold text-spruce">{title}</h1>
      <p className="max-w-3xl text-lg leading-relaxed">{intro}</p>
      <label className="block font-bold">
        Поиск по имени, улице, занятию
        <input className="mt-2 min-h-12 w-full rounded-2xl border border-sage px-4" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`rounded-full px-4 py-2 font-bold ${filter === "" ? "bg-spruce text-white" : "bg-white"}`} onClick={() => setFilter("")}>
          Все
        </button>
        {settings.neighborFilters.map((item) => (
          <button key={item} type="button" className={`rounded-full px-4 py-2 font-bold ${filter === item ? "bg-spruce text-white" : "bg-white"}`} onClick={() => setFilter(item)}>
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
            <article key={person.id} id={person.id} className="rounded-3xl bg-white p-5 shadow-soft">
              <div className="flex items-center gap-3">
                {person.avatarUrl ? <img src={person.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-full bg-sage font-bold">Яр</span>}
                <div>
                  <h2 className="text-2xl font-extrabold">{person.displayName}</h2>
                  <p>{person.streetName || "Улица скрыта"}</p>
                </div>
              </div>
              {person.occupation ? <p className="mt-3 font-semibold">{person.occupation}</p> : null}
              {person.about ? <p className="mt-2">{person.about}</p> : null}
              {person.services ? <p className="mt-2">Может помочь: {person.services}</p> : null}
              {person.skills.length > 0 ? <p className="mt-2">Умения: {person.skills.join(", ")}</p> : null}
              {person.interests.length > 0 ? <p className="mt-2">Интересы: {person.interests.join(", ")}</p> : null}
              {person.freeTime ? <p className="mt-2">Свободное время: {person.freeTime}</p> : null}
              {person.howHelpful ? <p className="mt-2">Чем полезен: {person.howHelpful}</p> : null}
              {person.contactMethods ? <p className="mt-2">Связь: {person.contactMethods}</p> : null}
              <p className="mt-2">{person.openToChat ? "Готов общаться" : "Пока без болталки"}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export const NeighborsPage = () => (
  <NeighborBrowser
    title="Наши соседи"
    intro="Здесь только те, кто сам открыл карточку. Телефон и номер дома в этот список не попадают."
  />
)

export const MeetPage = () => (
  <NeighborBrowser
    title="Познакомимся?"
    intro="Давайте знакомиться. Расскажите о себе в профиле, если хотите, чтобы соседи вас нашли. Про детей отдельные анкеты не ведём."
  />
)
