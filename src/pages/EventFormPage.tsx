import { useEffect, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { emptyEventDraft, EventForm } from "../components/events/EventForm"
import { Notice } from "../components/ui/Notice"
import type { EventDraft, Street } from "../domain/models"
import { supabaseConfigured } from "../lib/env"
import { usePageTitle } from "../lib/usePageTitle"
import { validateEventDraft, type FieldErrors } from "../lib/validators"
import { createEvent, getEvent, updateEvent } from "../services/eventService"
import { listStreets } from "../services/mapService"
import { uploadImage } from "../services/uploadService"
import { useAuth } from "../state/AuthProvider"

export const EventFormPage = () => {
  const { id } = useParams()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const { profile, loading, signedIn, profileError } = useAuth()
  usePageTitle(id ? "Изменить событие" : "Предложить событие")
  const [draft, setDraft] = useState<EventDraft>(emptyEventDraft(search.get("category") ?? ""))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [streets, setStreets] = useState<Street[]>([])
  const [cover, setCover] = useState<File | null>(null)
  const [existingCover, setExistingCover] = useState<string | null>(null)
  const [notice, setNotice] = useState("")
  const [tone, setTone] = useState<"info" | "bad" | "ok">("info")
  const [pending, setPending] = useState(false)

  useEffect(() => {
    void listStreets().then((result) => {
      if (result.ok) setStreets(result.data)
    })
  }, [])

  useEffect(() => {
    if (!profile) return
    setDraft((current) => ({
      ...current,
      authorName: current.authorName || profile.displayName,
      authorStreet: current.authorStreet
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
        category: event.category ?? "",
        capacity: event.capacity ? String(event.capacity) : "",
        streetId: event.streetId ?? "",
        placeLat: event.streetLat,
        placeLng: event.streetLng
      })
    })
  }, [id])

  const handleSubmit = async () => {
    const nextErrors = validateEventDraft(draft)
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
    if (!signedIn) {
      setNotice("Чтобы опубликовать событие, войдите. Сейчас вы гость, событие не отправлено.")
      setTone("bad")
      return
    }
    if (!profile) {
      setNotice(profileError || "Сессия есть, карточки нет. Событие не отправлено.")
      setTone("bad")
      return
    }
    if (profile.status !== "active") {
      setNotice("Учётная запись ограничена. Событие не отправлено.")
      setTone("bad")
      return
    }
    setPending(true)
    let coverUrl = existingCover
    if (cover) {
      const uploaded = await uploadImage("covers", cover)
      if (!uploaded.ok) {
        setNotice(uploaded.message)
        setTone("bad")
        setPending(false)
        return
      }
      coverUrl = uploaded.data
    }
    if (id) {
      const updated = await updateEvent(id, draft, profile.id, coverUrl)
      setPending(false)
      setNotice(updated.ok ? "Изменения записаны. Если событие уже было опубликовано, соседей предупредим о дате и месте." : updated.message)
      setTone(updated.ok ? "ok" : "bad")
      return
    }
    const created = await createEvent(draft, profile.id, coverUrl)
    setPending(false)
    if (!created.ok) {
      setNotice(created.message)
      setTone("bad")
      return
    }
    setTone("ok")
    setNotice(
      created.data.status === "published"
        ? "Событие опубликовано."
        : "Событие отправлено на проверку. На главной, карте и в календаре оно появится после публикации."
    )
    navigate(`/events/${created.data.id}`)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-4xl text-pine">{id ? "Изменить событие" : "Предложить событие"}</h1>
      <p>Новые события смотрит председатель. Дата может отсутствовать.</p>
      {loading ? <Notice>Проверяем вход…</Notice> : null}
      <EventForm
        draft={draft}
        errors={errors}
        streets={streets}
        notice={notice}
        noticeTone={tone}
        pending={pending}
        coverNote={supabaseConfigured ? "Необязательно. Можно не заполнять. JPEG, PNG или WebP, до 5 МБ." : "Необязательно. Без базы файл всё равно не уходит."}
        onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
        onCover={setCover}
        onSubmit={() => void handleSubmit()}
      />
    </div>
  )
}
