import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Notice } from "../components/ui/Notice"
import type { AppNotification, NotificationPrefs } from "../domain/models"
import { fcmConfigured, webPushConfigured } from "../lib/env"
import { irkutskClock } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { fcmStatus } from "../services/fcmAdapter"
import { listNotifications, loadPrefs, markAllRead, markNotificationRead, savePrefs } from "../services/notificationService"
import { describePush, disablePush, enablePush } from "../services/pushService"
import { useAuth } from "../state/AuthProvider"

export const NotificationsPage = () => {
  usePageTitle("Уведомления")
  const { profile } = useAuth()
  const [items, setItems] = useState<AppNotification[]>([])
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    newEvents: true,
    rsvp: true,
    eventChanges: true,
    chat: false,
    listings: false
  })
  const [notice, setNotice] = useState("")
  const push = webPushConfigured ? describePush() : null
  const fcm = fcmConfigured ? fcmStatus() : null

  const load = async () => {
    const result = await listNotifications()
    if (result.ok) setItems(result.data)
    else setNotice(result.message)
    if (profile) {
      const stored = await loadPrefs(profile.id)
      if (stored.ok) setPrefs(stored.data)
    }
  }

  useEffect(() => {
    void load()
  }, [profile?.id])

  const preferenceRows: Array<[keyof NotificationPrefs, string]> = [
    ["newEvents", "Новые мероприятия"],
    ["rsvp", "Записи и интерес к моим событиям"],
    ["eventChanges", "Изменения даты, времени и места"],
    ["listings", "Новые объявления барахолки"],
    ["chat", "Сообщения болталки"]
  ]

  return (
    <div className="plaque mx-auto max-w-2xl space-y-5 p-5">
      <h1 className="text-4xl text-pine">Уведомления</h1>
      <p>Колокольчик на сайте работает, когда есть база.</p>
      {notice ? <Notice>{notice}</Notice> : null}
      {!profile ? <Notice>Войдите, чтобы увидеть свои уведомления. Чужие мы не показываем. <Link to="/auth" className="font-medium">Войти</Link></Notice> : null}
      {profile ? (
        <Button tone="quiet" onClick={() => void markAllRead().then((result) => { setNotice(result.ok ? "Отметили прочитанными." : result.message); if (result.ok) void load() })}>
          Прочитать все
        </Button>
      ) : null}
      <ul className="space-y-3">
        {items.length === 0 ? <li>Пока пусто.</li> : null}
        {items.map((item) => (
          <li key={item.id} className="plaque p-4">
            <p className="font-medium">{item.title}</p>
            <p>{item.message}</p>
            <p className="text-ink/70">{irkutskClock(item.createdAt)}</p>
            {item.relatedEventId ? <Link to={`/events/${item.relatedEventId}`} className="font-medium text-spruce">Открыть событие</Link> : null}
            {!item.isRead && profile ? (
              <Button className="mt-2" tone="ghost" onClick={() => void markNotificationRead(item.id).then(() => void load())}>
                Прочитано
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      {profile ? (
        <section className="space-y-3 plaque p-4">
          <h2 className="text-2xl font-medium">Что присылать</h2>
          <p>Общая болталка не шлёт уведомление на каждое сообщение, чтобы не спамить. Галочка сохранится на будущее.</p>
          {preferenceRows.map(([key, label]) => (
            <label key={key} className="flex min-h-12 items-center gap-3">
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(event) => setPrefs({ ...prefs, [key]: event.target.checked })}
              />
              {label}
            </label>
          ))}
          <Button onClick={() => void savePrefs(profile.id, prefs).then((result) => setNotice(result.ok ? "Настройки уведомлений сохранены." : result.message))}>
            Сохранить настройки
          </Button>
        </section>
      ) : null}
      {push || fcm ? (
      <section className="space-y-3 plaque p-4">
        <h2 className="text-2xl font-medium">Уведомления браузера</h2>
        {push && push.state !== "off" ? <p>{push.detail}</p> : null}
        {fcm ? <p>{fcm.message}</p> : null}
        {profile && push?.state === "ready" ? (
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void enablePush(profile.id).then((result) => setNotice(result.ok ? result.data : result.message))}>
              Включить уведомления
            </Button>
            <Button tone="quiet" onClick={() => void disablePush(profile.id).then((result) => setNotice(result.ok ? "Подписка устройства выключена." : result.message))}>
              Выключить на этом аккаунте
            </Button>
          </div>
        ) : null}
      </section>
      ) : null}
    </div>
  )
}
