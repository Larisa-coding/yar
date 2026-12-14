import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { SchemeBoard } from "../components/map/SchemeBoard"
import { eventTone } from "../lib/eventTone"
import { readSchemePoint } from "../lib/schemePoint"
import { Button } from "../components/ui/Button"
import { Modal } from "../components/ui/Modal"
import { Field, FileField, TextInput } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import { eventStatusLabel } from "../content/defaults"
import type { EventCard, EventPhoto, RosterEntry, RsvpStatus } from "../domain/models"
import { forgetGuestEvent, isGuestEvent, isGuestRsvp, isLegacyTeaEvent, readEventPhone, readGuestPhone, rememberGuestEvent } from "../lib/guestEvents"
import { phoneTel } from "../lib/phone"
import { formatRubles } from "../lib/price"
import { eventHasPassed, formatEventWhen } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { addEventPhoto, cancelGuestRsvp, cancelResponse, deleteEvent, deleteEventPhoto, deleteGuestEvent, getEvent, guestEventAccess, listEventPhotos, loadRoster, myResponse, respondToEvent, rsvpAsGuest, type GuestAccess } from "../services/eventService"
import { toggleFavorite, listFavorites } from "../services/favoriteService"
import { uploadImage } from "../services/uploadService"
import { useAuth } from "../state/AuthProvider"

export const EventPage = () => {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [event, setEvent] = useState<EventCard | null>(null)
  const [missing, setMissing] = useState(false)
  const [message, setMessage] = useState("")
  const [response, setResponse] = useState<RsvpStatus | null>(null)
  const [roster, setRoster] = useState<RosterEntry[]>([])
  const [photos, setPhotos] = useState<EventPhoto[]>([])
  const [favoriteId, setFavoriteId] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [guestAccess, setGuestAccess] = useState<GuestAccess | null>(null)
  const [guestGoing, setGuestGoing] = useState(false)
  const [signupStep, setSignupStep] = useState<null | "choice" | "phone">(null)
  const [guestPhone, setGuestPhone] = useState("")
  const [phoneError, setPhoneError] = useState("")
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
    const people = await loadRoster(id)
    setRoster(people.ok ? people.data : [])
    setGuestGoing(!profile && isGuestRsvp(id))
    if (profile) {
      const mine = await myResponse(id, profile.id)
      if (mine.ok) setResponse(mine.data)
      const marks = await listFavorites(profile.id)
      if (marks.ok) setFavoriteId(marks.data.find((item) => item.targetType === "event" && item.targetId === id)?.id ?? null)
    }
  }

  useEffect(() => {
    void reload()
  }, [id, profile?.id])

  useEffect(() => {
    if (!event || profile || event.authorId?.trim()) {
      setGuestAccess(null)
      return
    }
    const legacy = isLegacyTeaEvent(event)
    if (!isGuestEvent(event.id) && !legacy) {
      setGuestAccess("deny")
      return
    }
    let live = true
    void guestEventAccess(event.id).then((access) => {
      if (!live) return
      if (access === "claimed" || (legacy && access !== "deny")) rememberGuestEvent(event.id)
      setGuestAccess(access)
    })
    return () => {
      live = false
    }
  }, [event, profile])

  const handleResponse = async (next: RsvpStatus) => {
    if (!event || !profile) return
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

  const handleComing = () => {
    if (!event) return
    if (event.status !== "published") {
      setMessage("Ответить можно только на опубликованное событие.")
      return
    }
    if (profile) {
      void handleResponse("going")
      return
    }
    setMessage("")
    setSignupStep("choice")
  }

  const closeSignup = () => {
    setSignupStep(null)
    setGuestPhone("")
    setPhoneError("")
  }

  const openPhone = () => {
    setGuestPhone("")
    setPhoneError("")
    setSignupStep("phone")
  }

  const handleConfirmPhone = async () => {
    if (!event) return
    const phoneText = guestPhone.trim()
    const digits = phoneText.replace(/\D/g, "")
    if (phoneText.length < 5 || phoneText.length > 32 || digits.length < 10) {
      setPhoneError("Напишите номер, по которому можно перезвонить.")
      return
    }
    setPending(true)
    const result = await rsvpAsGuest(event.id, phoneText)
    setPending(false)
    if (!result.ok) {
      setPhoneError("Запись не сохранилась.")
      return
    }
    setGuestGoing(true)
    setMessage("Вы записаны.")
    closeSignup()
    void reload()
  }

  const handleCancelSignup = async () => {
    if (!event) return
    setPending(true)
    const result = profile ? await cancelResponse(event.id, profile.id) : await cancelGuestRsvp(event.id)
    setPending(false)
    setMessage(result.ok ? "Запись снята." : result.message)
    if (result.ok) {
      if (!profile) setGuestGoing(false)
      void reload()
    }
  }

  const handleDelete = async () => {
    if (!event) return
    setPending(true)
    const guest = !profile && !event.authorId?.trim()
    const result = guest ? await deleteGuestEvent(event.id) : await deleteEvent(event.id)
    setPending(false)
    if (!result.ok) {
      setMessage(result.message)
      return
    }
    forgetGuestEvent(event.id)
    navigate("/", { replace: true })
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

  const authorId = event.authorId?.trim() ?? ""
  const accountOwns = Boolean(profile?.id && authorId && profile.id === authorId)
  const legacyTea = isLegacyTeaEvent(event)
  const sameBrowser = isGuestEvent(event.id)
  const ipAllows = guestAccess !== "deny" && (guestAccess !== "match" || sameBrowser)
  const guestOwns = !profile && !authorId && (sameBrowser || legacyTea) && ipAllows
  const canDelete = (accountOwns || guestOwns) && (event.status === "pending" || event.status === "published")
  const mine = accountOwns
  const finished = event.status === "completed" || (event.status === "published" && eventHasPassed(event))
  const registered = response === "going" || guestGoing || roster.some((person) => person.userId !== "" && person.userId === profile?.id)
  const savedPhone = !profile && guestGoing ? readGuestPhone(event.id) : { phone: "", signupId: "" }
  const attendees = roster.map((person) => {
    if (person.phone || !savedPhone.phone || !savedPhone.signupId) return person
    if (person.participantId !== savedPhone.signupId) return person
    return { ...person, phone: savedPhone.phone }
  })
  if (profile && response === "going" && !attendees.some((person) => person.userId === profile.id)) {
    attendees.push({
      participantId: profile.id,
      userId: profile.id,
      displayName: profile.displayName.trim() || "Сосед",
      phone: "",
      responseStatus: "going",
      signedAt: ""
    })
  }
  const contactPhone = event.contactPhone || readEventPhone(event.id)
  const ownGuestListed = attendees.some(
    (person) => person.userId === "" && (!savedPhone.signupId || person.participantId === savedPhone.signupId)
  )
  if (!profile && guestGoing && !ownGuestListed) {
    attendees.push({
      participantId: savedPhone.signupId || `guest-${event.id}`,
      userId: "",
      displayName: "Гость",
      phone: savedPhone.phone,
      responseStatus: "going",
      signedAt: ""
    })
  }
  return (
    <article className="plaque mx-auto max-w-3xl space-y-5 p-5">
      {event.coverUrl ? <img src={event.coverUrl} alt="" className="aspect-[16/9] w-full rounded-lg object-cover" /> : null}
      {finished ? <p className="font-medium text-spruce">Завершено</p> : event.status !== "published" ? <p className="font-medium text-spruce">{eventStatusLabel[event.status] ?? event.status}</p> : null}
      <h1 className="text-4xl font-medium">{event.title}</h1>
      {formatEventWhen(event) ? <p className="text-xl">{formatEventWhen(event)}</p> : null}
      {formatRubles(event.price) ? <p className="text-xl">{formatRubles(event.price)}</p> : null}
      {event.locationText ? <p>{event.locationText}</p> : null}
      {contactPhone ? (
        <p className="space-y-2">
          <span className="block text-lg">Телефон для связи</span>
          <a href={phoneTel(contactPhone)} className="sage-pill" aria-label={`Позвонить, ${contactPhone}`}>
            {contactPhone}
          </a>
        </p>
      ) : null}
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
      <div className="flex flex-wrap gap-2">
        {event.status === "published" && !finished ? (
          registered ? (
            <Button disabled={pending} onClick={() => void handleCancelSignup()}>Отменить запись</Button>
          ) : (
            <Button disabled={pending} onClick={handleComing}>Я приду</Button>
          )
        ) : null}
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
        {mine && !finished && (event.status === "pending" || event.status === "published") ? (
          <Link to={`/events/${event.id}/edit`} className="inline-flex min-h-14 items-center rounded-full border border-white/25 px-5 font-medium">Изменить</Link>
        ) : null}
        {canDelete ? (
          <Button tone="quiet" disabled={pending} onClick={() => void handleDelete()}>Удалить</Button>
        ) : null}
      </div>
      <section>
        <h2 className="text-2xl font-medium">Записались</h2>
        {attendees.length === 0 ? <p className="mt-2">Пока никто не записался.</p> : null}
        <ul className="mt-3 space-y-2">
          {attendees.map((person) => (
            <li key={person.participantId}>
              {person.userId ? (
                <Link
                  to={`/neighbors/${person.userId}`}
                  state={{ displayName: person.displayName }}
                  className="font-medium text-ink underline decoration-white/40 underline-offset-4"
                >
                  {person.displayName}
                </Link>
              ) : (
                <span className="inline-flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-medium">{person.displayName}</span>
                  {person.phone ? (
                    <a href={phoneTel(person.phone)} className="underline decoration-white/40 underline-offset-4" aria-label={`Позвонить гостю, ${person.phone}`}>
                      {person.phone}
                    </a>
                  ) : null}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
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
      <Modal title="Запись" open={signupStep === "choice"} onClose={closeSignup}>
        <div className="space-y-4 text-lg leading-snug">
          <p>Записаться можно и так, но лучше зарегистрироваться.</p>
          <div className="flex flex-col gap-2">
            <button type="button" className="sage-pill w-full" onClick={openPhone}>Через почту</button>
            <button type="button" className="sage-pill w-full" onClick={openPhone}>Через Яндекс ID</button>
            <Button disabled={pending} onClick={openPhone}>Записаться и так</Button>
          </div>
        </div>
      </Modal>
      <Modal title="Оставьте ваш номер" open={signupStep === "phone"} onClose={closeSignup}>
        <form
          className="space-y-4 text-lg leading-snug"
          onSubmit={(submit) => {
            submit.preventDefault()
            void handleConfirmPhone()
          }}
        >
          <p>Номер будет в списке записавшихся, чтобы можно было перезвонить.</p>
          <Field label="Ваш номер" error={phoneError}>
            <TextInput
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              aria-label="Ваш номер"
              value={guestPhone}
              maxLength={32}
              onChange={(input) => {
                setGuestPhone(input.target.value)
                setPhoneError("")
              }}
            />
          </Field>
          <Button type="submit" disabled={pending} className="w-full">
            Записаться
          </Button>
        </form>
      </Modal>
    </article>
  )
}
