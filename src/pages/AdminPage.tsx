import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Field, FileField, TextArea, TextInput } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import { eventStatusLabel, listingStatusLabel } from "../content/defaults"
import type { EventCard, ListingCard, Profile, ReportItem, SiteSettings } from "../domain/models"
import { usePageTitle } from "../lib/usePageTitle"
import { listModerationMessages, moderateMessage } from "../services/chatService"
import { deleteEvent, listEventsByStatus, setEventStatus } from "../services/eventService"
import { listReports, setReportStatus } from "../services/favoriteService"
import { deleteListing, listListingsByStatus, setListingStatus } from "../services/listingService"
import { listResidentsAdmin, updateResidentAdmin } from "../services/profileService"
import { saveSettings } from "../services/settingsService"
import { uploadMusic } from "../services/uploadService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"
import { AdminMapPanel } from "./admin/AdminMapPanel"

const tabs = ["обзор", "события", "жители", "объявления", "болталка", "жалобы", "настройки", "схема"] as const

export const AdminPage = () => {
  usePageTitle("Админка")
  const { configured, loading, profile } = useAuth()
  const { settings, reload } = useSettings()
  const [tab, setTab] = useState<(typeof tabs)[number]>("обзор")
  const [notice, setNotice] = useState("")
  const [pendingEvents, setPendingEvents] = useState<EventCard[]>([])
  const [people, setPeople] = useState<Profile[]>([])
  const [pendingListings, setPendingListings] = useState<ListingCard[]>([])
  const [reports, setReports] = useState<ReportItem[]>([])
  const [messages, setMessages] = useState<string[]>([])
  const [draft, setDraft] = useState<SiteSettings>(settings)
  const [reason, setReason] = useState("")

  useEffect(() => setDraft(settings), [settings])

  const load = async () => {
    const [events, residents, listings, reportResult, chat] = await Promise.all([
      listEventsByStatus("pending"),
      listResidentsAdmin(),
      listListingsByStatus("pending"),
      listReports(),
      listModerationMessages()
    ])
    if (events.ok) setPendingEvents(events.data)
    if (residents.ok) setPeople(residents.data)
    if (listings.ok) setPendingListings(listings.data)
    if (reportResult.ok) setReports(reportResult.data)
    if (chat.ok) setMessages(chat.data.map((item) => `${item.id} ${item.message}`))
    const failed = [events, residents, listings, reportResult, chat].find((item) => !item.ok)
    if (failed && !failed.ok) setNotice(failed.message)
  }

  useEffect(() => {
    if (profile?.role === "admin") void load()
  }, [profile?.id, profile?.role])

  if (!configured) {
    return (
      <div className="space-y-3">
        <h1 className="text-4xl font-extrabold text-spruce">Админка закрыта</h1>
        <Notice tone="warn">База не подключена. Роль администратора отсюда назначить нельзя, и панель не открывается.</Notice>
      </div>
    )
  }
  if (loading) return <Notice>Проверяем права…</Notice>
  if (!profile) {
    return (
      <div className="space-y-3">
        <h1 className="text-4xl font-extrabold text-spruce">Админка закрыта</h1>
        <Notice>Войдите под учётной записью с ролью администратора. Назначить её себе при регистрации нельзя.</Notice>
        <Link to="/auth" className="font-bold text-spruce">Войти</Link>
      </div>
    )
  }
  if (profile.role !== "admin") {
    return (
      <div className="space-y-3">
        <h1 className="text-4xl font-extrabold text-spruce">Недостаточно прав</h1>
        <Notice>Эта страница только для роли admin в базе. Имя и почта сами её не открывают.</Notice>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <h1 className="text-4xl font-extrabold text-spruce">Админка</h1>
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button key={item} type="button" className={`rounded-full px-4 py-2 font-bold ${tab === item ? "bg-spruce text-white" : "bg-white"}`} onClick={() => setTab(item)}>
            {item}
          </button>
        ))}
      </div>
      {notice ? <Notice>{notice}</Notice> : null}
      {tab === "обзор" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <article className="rounded-3xl bg-white p-4"><p className="text-3xl font-extrabold">{people.length}</p><p>Жителей в базе</p></article>
          <article className="rounded-3xl bg-white p-4"><p className="text-3xl font-extrabold">{pendingEvents.length}</p><p>Событий ждут проверки</p></article>
          <article className="rounded-3xl bg-white p-4"><p className="text-3xl font-extrabold">{pendingListings.length}</p><p>Объявлений ждут проверки</p></article>
          <article className="rounded-3xl bg-white p-4"><p className="text-3xl font-extrabold">{reports.filter((item) => item.status === "open").length}</p><p>Открытых жалоб</p></article>
        </div>
      ) : null}
      {tab === "события" ? (
        <div className="space-y-3">
          <Field label="Причина отказа">
            <TextInput value={reason} onChange={(event) => setReason(event.target.value)} />
          </Field>
          {pendingEvents.length === 0 ? <p>Очередь пуста.</p> : null}
          {pendingEvents.map((event) => (
            <article key={event.id} className="space-y-2 rounded-3xl bg-white p-4">
              <h2 className="text-xl font-extrabold">{event.title}</h2>
              <p>{eventStatusLabel[event.status]}</p>
              <p>{event.description}</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void setEventStatus(event.id, "published").then((result) => { setNotice(result.ok ? "Событие опубликовано." : result.message); if (result.ok) void load() })}>Опубликовать</Button>
                <Button tone="quiet" onClick={() => void setEventStatus(event.id, "rejected", reason || "Нужно поправить описание.").then((result) => { setNotice(result.ok ? "Событие отклонено." : result.message); if (result.ok) void load() })}>Отклонить</Button>
                <Button tone="danger" onClick={() => void deleteEvent(event.id).then((result) => { setNotice(result.ok ? "Событие удалено." : result.message); if (result.ok) void load() })}>Удалить</Button>
                <Link to={`/events/${event.id}/edit`}>Редактировать</Link>
              </div>
            </article>
          ))}
        </div>
      ) : null}
      {tab === "жители" ? (
        <div className="space-y-3">
          {people.map((person) => (
            <article key={person.id} className="space-y-2 rounded-3xl bg-white p-4">
              <h2 className="text-xl font-extrabold">{person.displayName}</h2>
              <p>{person.role} · {person.status} · {person.profilePublished ? "карточка открыта" : "карточка скрыта"}</p>
              <p>Телефон и номер дома здесь не показываются.</p>
              <div className="flex flex-wrap gap-2">
                <Button tone="quiet" onClick={() => void updateResidentAdmin(person.id, { status: person.status === "hidden" ? "active" : "hidden" }).then(() => void load())}>Скрыть или вернуть</Button>
                <Button tone="quiet" onClick={() => void updateResidentAdmin(person.id, { status: person.status === "blocked" ? "active" : "blocked" }).then(() => void load())}>Блок</Button>
                <Button tone="quiet" onClick={() => void updateResidentAdmin(person.id, { trustedPublisher: !person.trustedPublisher }).then(() => void load())}>
                  {person.trustedPublisher ? "Убрать автопубликацию" : "Разрешить автопубликацию"}
                </Button>
                {person.id !== profile.id ? (
                  <Button tone="quiet" onClick={() => void updateResidentAdmin(person.id, { role: person.role === "admin" ? "resident" : "admin" }).then(() => void load())}>
                    {person.role === "admin" ? "Снять админа" : "Сделать админом"}
                  </Button>
                ) : null}
                <Button tone="ghost" onClick={() => void updateResidentAdmin(person.id, { chatMutedUntil: new Date(Date.now() + 86400000).toISOString() }).then(() => void load())}>
                  Ограничить болталку на сутки
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
      {tab === "объявления" ? (
        <div className="space-y-3">
          {pendingListings.map((item) => (
            <article key={item.id} className="space-y-2 rounded-3xl bg-white p-4">
              <h2 className="text-xl font-extrabold">{item.title}</h2>
              <p>{listingStatusLabel[item.status]}</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void setListingStatus(item.id, "published").then((result) => { setNotice(result.ok ? "Объявление опубликовано." : result.message); if (result.ok) void load() })}>Опубликовать</Button>
                <Button tone="quiet" onClick={() => void setListingStatus(item.id, "rejected", reason || "Не прошло проверку.").then(() => void load())}>Отклонить</Button>
                <Button tone="danger" onClick={() => void deleteListing(item.id).then(() => void load())}>Удалить</Button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
      {tab === "болталка" ? (
        <ul className="space-y-2">
          {messages.map((line) => {
            const id = line.split(" ")[0]
            return (
              <li key={line} className="rounded-2xl bg-white p-3">
                <p>{line}</p>
                <Button tone="quiet" onClick={() => void moderateMessage(id, "hidden", "Скрыто председателем").then((result) => setNotice(result.ok ? "Сообщение скрыто." : result.message))}>Скрыть</Button>
              </li>
            )
          })}
        </ul>
      ) : null}
      {tab === "жалобы" ? (
        <ul className="space-y-2">
          {reports.map((report) => (
            <li key={report.id} className="rounded-2xl bg-white p-3">
              <p>{report.targetType}: {report.reason}</p>
              <p>{report.status}</p>
              <Button tone="quiet" onClick={() => void setReportStatus(report.id, "reviewed").then(() => void load())}>Разобрано</Button>
            </li>
          ))}
        </ul>
      ) : null}
      {tab === "настройки" ? (
        <div className="space-y-3">
          <Field label="Зима или лето для всех">
            <select className="min-h-12 w-full rounded-2xl border border-sage px-4" value={draft.seasonTheme} onChange={(event) => setDraft({ ...draft, seasonTheme: event.target.value === "summer" ? "summer" : "winter" })}>
              <option value="winter">Зима</option>
              <option value="summer">Лето</option>
            </select>
          </Field>
          <label className="flex min-h-12 items-center gap-3">
            <input type="checkbox" checked={draft.musicEnabled} onChange={(event) => setDraft({ ...draft, musicEnabled: event.target.checked })} />
            Плеер включён
          </label>
          <Field label="Приветствие">
            <TextArea value={draft.welcomeText} onChange={(event) => setDraft({ ...draft, welcomeText: event.target.value })} />
          </Field>
          <Field label="О проекте">
            <TextArea value={draft.aboutText} onChange={(event) => setDraft({ ...draft, aboutText: event.target.value })} />
          </Field>
          <Field label="Правила, каждый пункт с новой строки">
            <TextArea value={draft.rules.join("\n")} onChange={(event) => setDraft({ ...draft, rules: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} />
          </Field>
          <Field label="Срок объявления, дни">
            <TextInput value={String(draft.listingTtlDays)} onChange={(event) => setDraft({ ...draft, listingTtlDays: Number(event.target.value) || 60 })} />
          </Field>
          <FileField
            label="Свой трек"
            accept="audio/mpeg,audio/mp4,audio/webm,audio/ogg,audio/wav"
            onFile={(file) => {
              if (!file) return
              void uploadMusic(file).then(async (result) => {
                if (!result.ok) {
                  setNotice(result.message)
                  return
                }
                const saved = await saveSettings({ ...draft, musicTrackUrl: result.data })
                setNotice(saved.ok ? "Трек сохранён. Сам он не включается." : saved.message)
                if (saved.ok) await reload()
              })
            }}
          />
          <Button onClick={() => void saveSettings(draft).then(async (result) => { setNotice(result.ok ? "Настройки посёлка сохранены." : result.message); if (result.ok) await reload() })}>
            Сохранить тексты
          </Button>
        </div>
      ) : null}
      {tab === "схема" ? <AdminMapPanel settings={settings} onSaved={reload} /> : null}
    </div>
  )
}
