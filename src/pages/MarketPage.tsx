import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { EmptyState } from "../components/ui/EmptyState"
import { Notice } from "../components/ui/Notice"
import { categoryLabel, listingStatusLabel } from "../content/defaults"
import type { ListingCard } from "../domain/models"
import { formatCivilDate } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { listFavorites, toggleFavorite } from "../services/favoriteService"
import { deleteListing, listMyListings, listPublicListings, setListingStatus } from "../services/listingService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"

export const MarketPage = () => {
  usePageTitle("Куплю / продам")
  const { settings } = useSettings()
  const { profile } = useAuth()
  const [items, setItems] = useState<ListingCard[]>([])
  const [mine, setMine] = useState<ListingCard[]>([])
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const [showOld, setShowOld] = useState(false)
  const [message, setMessage] = useState("")
  const [favorites, setFavorites] = useState<Record<string, string>>({})

  const load = async () => {
    const result = await listPublicListings()
    if (result.ok) setItems(result.data)
    else setMessage(result.message)
    if (profile) {
      const own = await listMyListings(profile.id)
      if (own.ok) setMine(own.data)
      const marks = await listFavorites(profile.id)
      if (marks.ok) {
        setFavorites(Object.fromEntries(marks.data.filter((item) => item.targetType === "listing").map((item) => [item.targetId, item.id])))
      }
    }
  }

  useEffect(() => {
    void load()
  }, [profile?.id])

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return items.filter((item) => {
      if (!showOld && item.status === "expired") return false
      if (showOld && item.status !== "expired") return false
      if (category && item.category !== category) return false
      if (!needle) return true
      return `${item.title} ${item.description} ${item.authorName} ${item.streetName ?? ""}`.toLowerCase().includes(needle)
    })
  }, [items, query, category, showOld])

  if (!settings.sections.market) return <Notice>Барахолка выключена председателем.</Notice>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold text-spruce">Соседская барахолка</h1>
          <p>Куплю, продам, отдам, обменяю. Новые объявления сначала смотрит председатель.</p>
        </div>
        <Link to="/market/new" className="inline-flex min-h-12 items-center rounded-full bg-spruce px-5 font-bold text-white">
          Новое объявление
        </Link>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`rounded-full px-4 py-2 font-bold ${!showOld ? "bg-spruce text-white" : "bg-white"}`} onClick={() => setShowOld(false)}>
          Актуальные
        </button>
        <button type="button" className={`rounded-full px-4 py-2 font-bold ${showOld ? "bg-spruce text-white" : "bg-white"}`} onClick={() => setShowOld(true)}>
          Неактуальные
        </button>
        <button type="button" className={`rounded-full px-4 py-2 font-bold ${category === "" ? "bg-beige" : "bg-white"}`} onClick={() => setCategory("")}>
          Все категории
        </button>
        {settings.listingCategories.map((item) => (
          <button key={item.id} type="button" className={`rounded-full px-4 py-2 font-bold ${category === item.id ? "bg-beige" : "bg-white"}`} onClick={() => setCategory(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <input className="min-h-12 w-full rounded-2xl border border-sage px-4" placeholder="Поиск" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Поиск объявлений" />
      {message ? <Notice>{message}</Notice> : null}
      {shown.length === 0 ? <EmptyState title="Объявлений нет" text="Когда соседи что-то предложат, карточки появятся здесь." /> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {shown.map((item) => (
          <article key={item.id} className="rounded-3xl bg-white p-5 shadow-soft">
            {item.imageUrl ? <img src={item.imageUrl} alt="" className="mb-3 h-44 w-full rounded-2xl object-cover" /> : null}
            <p className="font-bold text-spruce">{categoryLabel(settings.listingCategories, item.category)}</p>
            <h2 className="text-2xl font-extrabold">{item.title}</h2>
            <p className="mt-2 text-xl">{item.price === null ? "Цена не указана" : `${item.price} ₽`}</p>
            <p className="mt-2">{item.description}</p>
            <p className="mt-2">{item.authorName}{item.streetName ? ` · ${item.streetName}` : ""}</p>
            <p>{formatCivilDate(item.createdAt.slice(0, 10))}</p>
            <p>Связь: {item.contactMethod}</p>
            {item.status === "expired" ? <p className="font-bold">Уже неактуально, но не удалено.</p> : null}
            {profile ? (
              <Button
                className="mt-3"
                tone="quiet"
                onClick={() =>
                  void toggleFavorite(profile.id, "listing", item.id, favorites[item.id] ?? null).then((result) => {
                    setMessage(result.ok ? "Отметка избранного сохранена." : result.message)
                    if (result.ok) void load()
                  })
                }
              >
                {favorites[item.id] ? "В избранном" : "В избранное"}
              </Button>
            ) : null}
          </article>
        ))}
      </div>
      {profile ? (
        <section className="space-y-3">
          <h2 className="text-2xl font-extrabold">Мои объявления</h2>
          {mine.length === 0 ? <p>Вы ещё ничего не предлагали.</p> : null}
          {mine.map((item) => (
            <article key={item.id} className="rounded-3xl bg-white p-4">
              <p className="font-bold">{item.title}</p>
              <p>{listingStatusLabel[item.status] ?? item.status}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link to={`/market/${item.id}/edit`} className="font-bold text-spruce">Изменить</Link>
                {item.status !== "closed" ? (
                  <Button tone="quiet" onClick={() => void setListingStatus(item.id, "closed").then((result) => { setMessage(result.ok ? "Объявление закрыто." : result.message); if (result.ok) void load() })}>
                    Закрыть
                  </Button>
                ) : null}
                {item.status === "pending" || item.status === "closed" || item.status === "rejected" ? (
                  <Button tone="danger" onClick={() => void deleteListing(item.id).then((result) => { setMessage(result.ok ? "Объявление удалено." : result.message); if (result.ok) void load() })}>
                    Удалить
                  </Button>
                ) : null}
              </div>
            </article>
          ))}
        </section>
      ) : null}
    </div>
  )
}
