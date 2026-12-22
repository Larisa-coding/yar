import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Notice } from "../components/ui/Notice"
import { listingStatusLabel } from "../content/defaults"
import type { ListingCard } from "../domain/models"
import { boardKindOf, boardKinds } from "../lib/boardKind"
import { listingPhone, phoneTel } from "../lib/phone"
import { formatCivilDate } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { listFavorites, toggleFavorite } from "../services/favoriteService"
import { deleteListing, listMyListings, listPublicListings, setListingStatus } from "../services/listingService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"

export const MarketPage = () => {
  usePageTitle("Доска объявлений")
  const { settings } = useSettings()
  const { profile } = useAuth()
  const [search, setSearch] = useSearchParams()
  const picked = search.get("kind")
  const active = picked === "sell" || picked === "service" || picked === "request" ? picked : ""
  const [items, setItems] = useState<ListingCard[]>([])
  const [mine, setMine] = useState<ListingCard[]>([])
  const [query, setQuery] = useState("")
  const [message, setMessage] = useState("")
  const [favorites, setFavorites] = useState<Record<string, string>>({})

  const load = async () => {
    const result = await listPublicListings()
    if (result.ok) setItems(result.data)
    else setMessage(result.message)
    if (profile) {
      const own = await listMyListings(profile.id)
      if (own.ok) {
        setMine(own.data)
        if (result.ok) {
          const byId = new Map(result.data.map((item) => [item.id, item]))
          own.data.forEach((item) => {
            if (item.status === "rejected") return
            if (!byId.has(item.id)) byId.set(item.id, item)
          })
          setItems([...byId.values()])
        }
      } else setMessage(own.message)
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
      if (item.status === "expired" || item.status === "closed" || item.status === "rejected") return false
      if (!needle) return true
      return `${item.title} ${item.description} ${item.authorName}`.toLowerCase().includes(needle)
    })
  }, [items, query])

  if (!settings.sections.market && !settings.sections.help) return <Notice>Доска объявлений сейчас выключена.</Notice>

  const groups = boardKinds
    .filter((kind) => !active || kind.id === active)
    .map((kind) => ({ ...kind, items: shown.filter((item) => boardKindOf(item.category) === kind.id) }))

  return (
    <div className="space-y-5">
      <h1 className="text-4xl text-pine">Доска объявлений</h1>
      <div className="grid gap-3 md:grid-cols-3">
        {boardKinds.map((kind) => (
          <button
            key={kind.id}
            type="button"
            data-haptic
            aria-pressed={active === kind.id}
            className={`glass-card p-4 text-left ${active === kind.id ? "ring-1 ring-white/50" : ""}`}
            onClick={() => setSearch(active === kind.id ? {} : { kind: kind.id })}
          >
            <span className="block text-xl font-medium">{kind.title}</span>
            <span className="mt-1 block text-lg text-ink/80">{kind.text}</span>
          </button>
        ))}
      </div>
      <input className="box-border block h-14 w-full min-w-0 max-w-full rounded-2xl border border-white/35 bg-[rgba(7,30,36,0.62)] px-4 text-lg text-ink outline-none backdrop-blur-md" placeholder="Поиск" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Поиск объявлений" />
      {message ? <Notice>{message}</Notice> : null}
      {groups.map((group) => (
        <section key={group.id} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-medium">{group.title}</h2>
            <Link to={`/market/new?kind=${group.id}`} className="sage-pill">Добавить</Link>
          </div>
          {group.items.length === 0 ? <p className="glass-card p-4 text-lg">Пока пусто.</p> : null}
          <div className="grid gap-4 md:grid-cols-2">
        {group.items.map((item) => (
          <article key={item.id} className="glass-card p-5">
            {item.imageUrls.length > 0 ? (
              <div className={`mb-3 grid gap-2 ${item.imageUrls.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                {item.imageUrls.map((url) => (
                  <img key={url} src={url} alt="" className="h-44 w-full rounded-lg object-cover" />
                ))}
              </div>
            ) : null}

            <h2 className="text-2xl font-medium">{item.title}</h2>
            {item.price !== null ? <p className="mt-2 text-xl">{item.price} ₽</p> : null}
            <p className="mt-2 whitespace-pre-wrap">{item.description}</p>
            {item.authorId ? (
              <Link
                to={`/neighbors/${item.authorId}`}
                state={{ displayName: item.authorName }}
                className="glass-card mt-3 flex items-center gap-3 p-3"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-sage font-medium">Яр</span>
                <span>
                  <span className="block text-lg font-medium">{item.authorName || "Сосед"}</span>
                  <span className="block text-base text-ink/80">Открыть карточку</span>
                </span>
              </Link>
            ) : null}
            {listingPhone(item.contactMethod) ? (
              <p className="mt-3">
                <a
                  href={phoneTel(listingPhone(item.contactMethod))}
                  className="sage-pill"
                  aria-label={`Позвонить, ${listingPhone(item.contactMethod)}`}
                >
                  {listingPhone(item.contactMethod)}
                </a>
              </p>
            ) : null}
            <p className="mt-2">{formatCivilDate(item.createdAt.slice(0, 10))}</p>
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
        </section>
      ))}
      {profile ? (
        <section className="space-y-3">
          <h2 className="text-2xl font-medium">Мои объявления</h2>
          {mine.length === 0 ? <p>Вы ещё ничего не предлагали.</p> : null}
          {mine.map((item) => (
            <article key={item.id} className="plaque p-4">
              <p className="font-medium">{item.title}</p>
              <p>{listingStatusLabel[item.status] ?? item.status}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link to={`/market/${item.id}/edit`} className="font-medium text-spruce">Изменить</Link>
                <Button
                  tone="quiet"
                  onClick={() =>
                    void (async () => {
                      const removed = await deleteListing(item.id)
                      if (removed.ok) {
                        setMessage("Объявление снято.")
                        void load()
                        return
                      }
                      const closed = await setListingStatus(item.id, "closed")
                      if (!closed.ok) {
                        setMessage(closed.message)
                        return
                      }
                      const again = await deleteListing(item.id)
                      setMessage(again.ok ? "Объявление снято." : again.message)
                      if (again.ok) void load()
                    })()
                  }
                >
                  Снять
                </Button>
              </div>
            </article>
          ))}
        </section>
      ) : null}
    </div>
  )
}
