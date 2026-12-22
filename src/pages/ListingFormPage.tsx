import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Field, TextInput } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import type { ListingDraft } from "../domain/models"
import { boardKinds, type BoardKind } from "../lib/boardKind"
import { supabaseConfigured } from "../lib/env"
import { listingPhone } from "../lib/phone"
import { usePageTitle } from "../lib/usePageTitle"
import { validateListingDraft, type FieldErrors } from "../lib/validators"
import { createListing, listMyListings, packListingImages, updateListing } from "../services/listingService"
import { uploadImage } from "../services/uploadService"
import { useAuth } from "../state/AuthProvider"

const photoLimit = 3
const photoMaxBytes = 5 * 1024 * 1024

const emptyDraft = (): ListingDraft => ({
  title: "",
  description: "",
  category: "sell",
  price: "",
  streetId: "",
  streetLabel: "",
  contactMethod: ""
})

const kindFromSearch = (value: string | null): BoardKind =>
  value === "service" || value === "request" ? value : "sell"

export const ListingFormPage = () => {
  const { id } = useParams()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const { loading, signedIn, profile, privateProfile, profileError } = useAuth()
  const kind = kindFromSearch(search.get("kind"))
  const [draft, setDraft] = useState<ListingDraft>({ ...emptyDraft(), category: kind })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [notice, setNotice] = useState("")
  const [photoError, setPhotoError] = useState("")
  const [keptPhotos, setKeptPhotos] = useState<string[]>([])
  const [photoFiles, setPhotoFiles] = useState<File[]>([])
  const sellForm = draft.category !== "service" && draft.category !== "request"
  const photoPreviews = useMemo(() => photoFiles.map((file) => URL.createObjectURL(file)), [photoFiles])
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => () => photoPreviews.forEach((url) => URL.revokeObjectURL(url)), [photoPreviews])

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (!window.matchMedia("(min-width: 768px)").matches) return
      const target = event.target
      if (!(target instanceof Node)) return
      if (formRef.current?.contains(target)) return
      if (target instanceof Element && target.closest("a, button, input, textarea, select, label")) return
      if (window.history.length > 1) navigate(-1)
      else navigate("/market")
    }
    document.addEventListener("click", handleOutside)
    return () => document.removeEventListener("click", handleOutside)
  }, [navigate])
  const kindTitle = boardKinds.find((item) => item.id === (draft.category === "service" || draft.category === "request" ? draft.category : "sell"))?.title ?? "Объявление"
  usePageTitle(id ? "Изменить объявление" : kindTitle)

  useEffect(() => {
    if (draft.contactMethod || !privateProfile?.phone) return
    setDraft((current) => (current.contactMethod ? current : { ...current, contactMethod: privateProfile.phone }))
  }, [draft.contactMethod, privateProfile?.phone])

  useEffect(() => {
    if (!id || !profile) return
    void listMyListings(profile.id).then((result) => {
      if (!result.ok) {
        setNotice(result.message)
        return
      }
      const item = result.data.find((entry) => entry.id === id)
      if (!item) return
      setDraft({
        title: item.title,
        description: item.description,
        category: item.category || "sell",
        price: item.price === null ? "" : String(item.price).replace(".", ","),
        streetId: item.streetId ?? "",
        streetLabel: item.streetName ?? "",
        contactMethod: listingPhone(item.contactMethod)
      })
      setKeptPhotos(item.imageUrls)
      setPhotoFiles([])
    })
  }, [id, profile])

  const handlePhotos = (list: FileList | null) => {
    const picked = [...(list ?? [])]
    if (picked.length === 0) return
    const tooBig = picked.find((file) => file.size > photoMaxBytes)
    if (tooBig) {
      setPhotoError("Фото больше 5 МБ. Его не приняли.")
      return
    }
    const room = photoLimit - keptPhotos.length - photoFiles.length
    if (picked.length > room) {
      setPhotoError("Можно загрузить не больше 3 фото.")
      return
    }
    setPhotoError("")
    setPhotoFiles((current) => [...current, ...picked])
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const next = validateListingDraft(draft)
    setErrors(next)
    if (Object.keys(next).length > 0) {
      setNotice("Проверьте поля. Объявление не сохранено.")
      return
    }
    if (!supabaseConfigured) {
      setNotice("База не подключена. Объявление не сохранено.")
      return
    }
    if (loading) {
      setNotice("Проверяем вход. Объявление пока не сохранено.")
      return
    }
    if (signedIn && !profile) {
      setNotice(profileError || "Сессия есть, карточки нет. Объявление не сохранено.")
      return
    }
    const uploaded: string[] = [...keptPhotos]
    if (sellForm) {
      for (const file of photoFiles) {
        if (file.size > photoMaxBytes) {
          setPhotoError("Фото больше 5 МБ. Его не приняли.")
          setNotice("Проверьте поля. Объявление не сохранено.")
          return
        }
        const stored = await uploadImage("listings", file)
        if (!stored.ok) {
          setPhotoError(stored.message)
          setNotice("Объявление не сохранено.")
          return
        }
        uploaded.push(stored.data)
      }
    }
    const imageUrl = sellForm ? packListingImages(uploaded) : null
    if (id) {
      if (!profile) {
        setNotice("Изменить объявление может тот, кто вошёл и написал его.")
        return
      }
      const updated = await updateListing(id, draft, profile.id, imageUrl)
      setNotice(updated.ok ? "Изменения записаны." : updated.message)
      return
    }
    const created = await createListing(draft, profile?.id ?? null, imageUrl)
    if (!created.ok) {
      setNotice(created.message)
      return
    }
    setNotice("Объявление опубликовано.")
    navigate("/market")
  }

  return (
    <form ref={formRef} className="plaque mx-auto min-w-0 max-w-2xl space-y-4 overflow-x-clip p-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <h1 className="text-4xl text-pine">{id ? "Изменить объявление" : kindTitle}</h1>
      {notice ? <Notice>{notice}</Notice> : null}
      <Field label="Название" error={errors.title}>
        <TextInput value={draft.title} maxLength={120} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
      </Field>
      {draft.category === "request" ? null : (
      <Field label="Цена, ₽" error={errors.price}>
        <TextInput
          inputMode="decimal"
          value={draft.price}
          placeholder="₽"
          onChange={(event) => setDraft({ ...draft, price: event.target.value })}
        />
      </Field>
      )}
      {sellForm ? (
        <Field label="Фото" hint="Можно 2–3 фото, каждое не больше 5 МБ." error={photoError}>
          <div className="space-y-3">
            {keptPhotos.length + photoFiles.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {keptPhotos.map((url) => (
                  <button
                    key={url}
                    type="button"
                    className="relative"
                    aria-label="Убрать фото"
                    onClick={() => setKeptPhotos((current) => current.filter((item) => item !== url))}
                  >
                    <img src={url} alt="" className="h-24 w-full rounded-lg object-cover" />
                  </button>
                ))}
                {photoFiles.map((file, index) => (
                  <button
                    key={`${file.name}-${index}`}
                    type="button"
                    className="relative"
                    aria-label={`Убрать фото ${file.name}`}
                    onClick={() => setPhotoFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    <img src={photoPreviews[index]} alt="" className="h-24 w-full rounded-lg object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
            {keptPhotos.length + photoFiles.length < photoLimit ? (
              <label className="glass flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-line/15 px-3 py-2">
                <span className="shrink-0 rounded-full bg-pine px-4 py-2 font-medium text-milk">Выбрать</span>
                <span>Добавить фото</span>
                <input
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  aria-label="Добавить фото"
                  onChange={(event) => {
                    handlePhotos(event.target.files)
                    event.target.value = ""
                  }}
                />
              </label>
            ) : null}
          </div>
        </Field>
      ) : null}
      <Field label="Телефон для связи" hint="Номер нужен, чтобы с вами можно было связаться." error={errors.contactMethod}>
        <TextInput
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          aria-label="Телефон для связи"
          value={draft.contactMethod}
          onChange={(event) => setDraft({ ...draft, contactMethod: event.target.value })}
        />
      </Field>
      <Button type="submit">Опубликовать</Button>
    </form>
  )
}
