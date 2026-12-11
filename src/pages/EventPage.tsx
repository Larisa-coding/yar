import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { RsvpBar } from "../components/events/RsvpBar"
import { SchemeBoard } from "../components/map/SchemeBoard"
import { eventTone } from "../lib/eventTone"
import { readSchemePoint } from "../lib/schemePoint"
import { Button } from "../components/ui/Button"
import { FileField } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import { eventStatusLabel } from "../content/defaults"
import type { EventCard, EventPhoto, RosterEntry, RsvpStatus } from "../domain/models"
import { irkutskClock, formatEventWhen } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { addEventPhoto, deleteEvent, deleteEventPhoto, getEvent, listEventPhotos, loadRoster, myResponse, respondToEvent, setEventStatus } from "../services/eventService"
import { sendReport, toggleFavorite, listFavorites } from "../services/favoriteService"
import { uploadImage } from "../services/uploadService"
import { useAuth } from "../state/AuthProvider"

export const EventPage = () => {
  const { id = "" } = useParams()
  const { profile } = useAuth()
  const [event, setEvent] = useState<EventCard | null>(null)
  const [missing, setMissing] = useState(false)
  const [message, setMessage] = useState("")
  const [response, setResponse] = useState<RsvpStatus | null>(null)
  const [roster, setRoster] = useState<RosterEntry[]>([])
  const [photos, setPhotos] = useState<EventPhoto[]>([])
  const [favoriteId, setFavoriteId] = useState<string | null>(null)
  const [reason, setReason] = useState("")
  const [pending, setPending] = useState(false)
  usePageTitle(event?.title ?? "Событие")

  const reload = async () => {
    const result = await getEvent(id)
    if (!result.ok) {
      setMessage(result.message)
      return
    }
    setEvent(result.data)
    setMissing(!result.data)
    if (!result.data) return
    const pictures = await listEventPhotos(id)
    if (pictures.ok) setPhotos(pictures.data)
    if (profile) {
      const mine = await myResponse(id, profile.id)
      if (mine.ok) setResponse(mine.data)
      const marks = await listFavorites(profile.id)
      if (marks.ok) setFavoriteId(marks.data.find((item) => item.targetType === "event" && item.targetId === id)?.id ?? null)
      if (profile.id === result.data.authorId || profile.role === "admin") {
        const people = await loadRoster(id)
        if (people.ok) setRoster(people.data)
      }
    }
  }

  useEffect(() => {
    void reload()
  }, [id, profile?.id])

  const handleResponse = async (next: RsvpStatus) => {
    if (!profile || !event) {
      setMessage("Чтобы ответить, войдите. Отклик не записан.")
      return
    }
    if (event.status !== "published") {
      setMessage("Ответить можно только на опубликованное событие.")
      return
    }
    setPending(true)
    const result = await respondToEvent(event.id, profile.id, next)
    setPending(false)
    setMessage(result.ok ? "Ответ сохранён. Его можно поменять." : result.message)
    if (result.ok) void reload()
  }

  const handleStatus = async (status: EventCard["status"]) => {
    if (!event) return
    const result = await setEventStatus(event.id, status)
    setMessage(result.ok ? "Статус обновлён." : result.message)
    if (result.ok) void reload()
  }

  const photoFileName = (url: string) => {
    const leaf = decodeURIComponent(url.split("?")[0]?.split("/").pop() ?? "")
    const match = leaf.match(/\.(jpe?g|png|webp)$/i)
    return `svetly-yar${match ? match[0].toLowerCase() : ".jpg"}`
  }

  const handleDownload = async (photo: EventPhoto) => {
    setMessage("")
    try {
      const response = await fetch(photo.imageUrl)
      if (!response.ok) throw new Error("fetch")
      const blob = await response.blob()
      const file = new File([blob], photoFileName(photo.imageUrl), { type: blob.type || "image/jpeg" })
      const phone = window.matchMedia("(pointer: coarse)").matches
      if (phone && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: event?.title ?? "Фото" })
        return
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = file.name
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      window.open(photo.imageUrl, "_blank", "noopener")
      setMessage("Фото открыто. На телефоне его можно сохранить в галерею долгим нажатием.")
    }
  }

  const handleDeletePhoto = async (photo: EventPhoto) => {
    const result = await deleteEventPhoto(photo.id, photo.imageUrl)
    setMessage(result.ok ? "Фото удалено." : result.message)
    if (result.ok) setPhotos((current) => current.filter((item) => item.id !== photo.id))
  }

  const handlePhoto = async (file: File | null) => {
    if (!file || !profile || !event) {
      setMessage("Фото не загружено.")
      return
    }
    const uploaded = await uploadImage("photos", file)
    if (!uploaded.ok) {
      setMessage(uploaded.message)
      return
    }
    const saved = await addEventPhoto(event.id, profile.id, uploaded.data, "")
    setMessage(saved.ok ? "Фото добавлено в архив встречи." : saved.message)
    if (saved.ok) void reload()
  }

  if (!event) {
    return (
      <div className="space-y-3">
        <h1 className="text-4xl text-pine">Событие</h1>
        <Notice tone={missing ? "info" : "warn"}>{missing ? "Такого события нет или оно ещё не опубликовано." : message || "Ищем событие…"}</Notice>
      </div>
    )
  }

  const mine = profile?.id === event.authorId
  return (
    <article className="plaque mx-auto max-w-3xl space-y-5 p-5">
      {event.coverUrl ? <img src={event.coverUrl} alt="" className="aspect-[16/9] w-full rounded-lg object-cover" /> : null}
      {event.status !== "published" ? <p className="font-medium text-spruce">{eventStatusLabel[event.status] ?? event.status}</p> : null}
      <h1 className="text-4xl font-medium">{event.title}</h1>
      {formatEventWhen(event) ? <p className="text-xl">{formatEventWhen(event)}</p> : null}
      {event.locationText ? <p>{event.locationText}</p> : null}
      {readSchemePoint(event.streetLat, event.streetLng) ? (
        <SchemeBoard
          events={[
            {
              id: event.id,
              title: event.title,
              point: readSchemePoint(event.streetLat, event.streetLng)!,
              color: eventTone(event.accent).dot
            }
          ]}
        />
      ) : null}
      <p>Ведёт {event.authorName}</p>
      {event.description ? <p className="text-lg leading-relaxed">{event.description}</p> : null}
      {message ? <Notice>{message}</Notice> : null}
      {event.status === "published" ? <RsvpBar value={response} pending={pending} onPick={(value) => void handleResponse(value)} /> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          tone="quiet"
          onClick={() => {
            if (!profile) {
              setMessage("Избранное хранится в базе. Войдите, отметка не сохранена.")
              return
            }
            void toggleFavorite(profile.id, "event", event.id, favoriteId).then((result) => {
              setMessage(result.ok ? (favoriteId ? "Убрали из избранного." : "Добавили в избранное.") : result.message)
              if (result.ok) void reload()
            })
          }}
        >
          {favoriteId ? "В избранном" : "В избранное"}
        </Button>
        {mine ? <Link to={`/events/${event.id}/edit`} className="inline-flex min-h-14 items-center rounded-xl border border-line/15 glass px-5 font-medium">Изменить</Link> : null}
        {mine && (event.status === "pending" || event.status === "published") ? (
          <Button tone="quiet" onClick={() => void handleStatus("cancelled")}>Отменить событие</Button>
        ) : null}
        {mine && event.status === "published" ? (
          <Button tone="quiet" onClick={() => void handleStatus("completed")}>Завершить</Button>
        ) : null}
        {mine && event.status === "pending" ? (
          <Button tone="danger" onClick={() => void deleteEvent(event.id).then((result) => setMessage(result.ok ? "Черновик удалён." : result.message))}>Удалить</Button>
        ) : null}
      </div>
      {(mine || profile?.role === "admin") && roster.length > 0 ? (
        <section>
          <h2 className="text-2xl font-medium">Кто откликнулся</h2>
          <ul className="mt-3 space-y-2">
            {roster.map((person) => (
              <li key={person.participantId} className="plaque p-3">
                <span className="font-medium">{person.displayName}</span>
                <span className="block">{person.responseStatus === "going" ? "Придёт" : person.responseStatus === "interested" ? "Интересно" : "Не сможет"}</span>
                <span className="block text-ink/70">{irkutskClock(person.signedAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="space-y-3">
        <h2 className="text-2xl font-medium">Фото после встречи</h2>
        {photos.length === 0 ? <p>Пока пусто.</p> : null}
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {photos.map((photo) => (
            <figure key={photo.id} className="min-w-0 space-y-2">
              <img src={photo.imageUrl} alt={photo.caption || event.title} className="w-full max-w-full rounded-xl" />
              <div className="flex flex-wrap gap-2">
                <Button tone="quiet" aria-label="Скачать фото и сохранить в галерею" onClick={() => void handleDownload(photo)}>
                  Скачать
                </Button>
                {profile?.id === photo.authorId ? (
                  <Button tone="danger" aria-label="Удалить своё фото" onClick={() => void handleDeletePhoto(photo)}>
                    Удалить
                  </Button>
                ) : null}
              </div>
            </figure>
          ))}
        </div>
        {mine ? <FileField label="Добавить фото" accept="image/jpeg,image/png,image/webp" onFile={(file) => void handlePhoto(file)} /> : null}
      </section>
      <section className="space-y-2">
        <h2 className="text-2xl font-medium">Пожаловаться</h2>
        <textarea className="min-h-32 w-full rounded-xl border border-line/15 glass px-4 py-3" value={reason} onChange={(input) => setReason(input.target.value)} />
        <Button
          tone="quiet"
          onClick={() => {
            if (!profile) {
              setMessage("Жалоба уходит только от вошедшего жителя. Сейчас она не отправлена.")
              return
            }
            void sendReport(profile.id, "event", event.id, reason).then((result) => setMessage(result.ok ? "Жалоба отправлена." : result.message))
          }}
        >
          Отправить жалобу
        </Button>
      </section>
    </article>
  )
}
