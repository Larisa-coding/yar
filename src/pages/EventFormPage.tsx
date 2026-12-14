import { useEffect, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { emptyEventDraft, EventForm } from "../components/events/EventForm"
import { Notice } from "../components/ui/Notice"
import type { EventDraft } from "../domain/models"
import { supabaseConfigured } from "../lib/env"
import { usePageTitle } from "../lib/usePageTitle"
import { validateEventDraft, type FieldErrors } from "../lib/validators"
import { rememberEventPhone, rememberGuestEvent } from "../lib/guestEvents"
import { lightHaptic } from "../lib/haptic"
import { createEvent, getEvent, updateEvent } from "../services/eventService"
import { useAuth } from "../state/AuthProvider"

export const EventFormPage = () => {
  const { id } = useParams()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const { profile, privateProfile, loading, signedIn, profileError } = useAuth()
  const profilePhone = privateProfile?.phone.trim() ?? ""
  const phoneRequired = !profile || !profilePhone
  const helpRequest = search.get("help") === "1"
  const [draft, setDraft] = useState<EventDraft>(emptyEventDraft(helpRequest ? "help" : (search.get("category") ?? "")))
  const helpForm = helpRequest || draft.category === "help"
  usePageTitle(id ? "Изменить событие" : helpForm ? "Где нужна помощь" : "Предложить событие")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [existingCover, setExistingCover] = useState<string | null>(null)
  const [notice, setNotice] = useState("")
  const [tone, setTone] = useState<"info" | "bad" | "ok">("info")
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!profile) return
    setDraft((current) => ({
      ...current,
      authorName: current.authorName || profile.displayName || "Сосед",
      authorStreet: current.authorStreet || "посёлок"
    }))
  }, [profile])

  useEffect(() => {
    if (!id) return
    void getEvent(id).then((result) => {
      if (!result.ok || !result.data) {
        setNotice(result.ok ? "Событие не найдено." : result.message)
        setTone("bad")
        return
      }
      const event = result.data
      setExistingCover(event.coverUrl)
      setDraft({
        title: event.title,
        authorName: event.authorName,
        authorStreet: event.authorStreetLabel,
        description: event.description,
        locationText: event.locationText,
        eventDate: event.eventDate ?? "",
        eventTime: event.eventTime?.slice(0, 5) ?? "",
        price: event.price === null ? "" : String(event.price).replace(".", ","),
        category: event.category ?? "",
        capacity: event.capacity ? String(event.capacity) : "",
        streetId: event.streetId ?? "",
        placeLat: event.streetLat,
        placeLng: event.streetLng,
        accent: event.accent || "plaster",
        contactPhone: event.contactPhone
      })
    })
  }, [id])

  const handleSubmit = async () => {
    const readyDraft = {
      ...draft,
      contactPhone: draft.contactPhone.trim() || profilePhone
    }
    const nextErrors = validateEventDraft(readyDraft, phoneRequired)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setNotice("Проверьте поля, событие не отправлено.")
      setTone("bad")
      return
    }
    if (!supabaseConfigured) {
      setNotice(
        profile
          ? "База не подключена, событие не сохранено и соседям не отправлено."
          : "Вы не вошли, и база не подключена. Событие не сохранено и никому не отправлено."
      )
      setTone("bad")
      return
    }
    if (loading) {
      setNotice("Проверяем вход. Событие пока не отправлено.")
      setTone("info")
      return
    }
    if (signedIn && !profile) {
      setNotice(profileError || "Сессия есть, карточки нет. Событие не отправлено.")
      setTone("bad")
      return
    }
    if (profile && profile.status !== "active") {
      setNotice("Учётная запись ограничена. Событие не отправлено.")
      setTone("bad")
      return
    }
    setPending(true)
    const coverUrl = existingCover
    const ready = {
      ...readyDraft,
      authorName: draft.authorName.trim() || profile?.displayName || "Сосед",
      authorStreet: draft.authorStreet.trim() || "посёлок"
    }
    if (id) {
      if (!profile) {
        setPending(false)
        setNotice("Изменить событие может тот, кто его добавил. Войдите в тот же аккаунт.")
        setTone("bad")
        return
      }
      const updated = await updateEvent(id, ready, profile.id, coverUrl)
      if (updated.ok && ready.contactPhone.trim()) rememberEventPhone(id, ready.contactPhone)
      setPending(false)
      if (updated.ok) lightHaptic("event-added")
      setNotice(updated.ok ? "Изменения записаны. Если событие уже было опубликовано, соседей предупредим о дате и месте." : updated.message)
      setTone(updated.ok ? "ok" : "bad")
      return
    }
    const created = await createEvent(ready, profile?.id ?? null, coverUrl)
    setPending(false)
    if (!created.ok) {
      setNotice(created.message)
      setTone("bad")
      return
    }
    if (!profile) rememberGuestEvent(created.data.id)
    if (ready.contactPhone.trim()) rememberEventPhone(created.data.id, ready.contactPhone)
    lightHaptic("event-added")
    setTone("ok")
    setNotice(created.data.status === "published" ? "Событие опубликовано. Оно уже в списке, в календаре и на карте." : `Событие записано со статусом «${created.data.status}».`)
    navigate(`/events/${created.data.id}`)
  }

  return (
    <div className="mx-auto min-w-0 max-w-2xl space-y-4">
      <h1 className="text-4xl text-pine">{id ? "Изменить событие" : helpForm ? "Где нужна помощь" : "Предложить событие"}</h1>
      <p>
        {helpForm
          ? "Название и где это нужно. Соседи увидят запись сразу."
          : "Название, пара слов и при желании точка на карте. Событие сразу видно соседям."}
      </p>
      {loading ? <Notice>Проверяем вход…</Notice> : null}
      <EventForm
        draft={draft}
        errors={errors}
        notice={notice}
        noticeTone={tone}
        pending={pending}
        showBrief={!helpForm}
        phoneRequired={phoneRequired}
        onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
        onSubmit={() => void handleSubmit()}
      />
    </div>
  )
}
