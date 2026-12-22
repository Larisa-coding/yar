import { useEffect, useState, type FormEvent } from "react"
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
import { createListing, listMyListings, updateListing } from "../services/listingService"
import { useAuth } from "../state/AuthProvider"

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
    })
  }, [id, profile])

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
    if (id) {
      if (!profile) {
        setNotice("Изменить объявление может тот, кто вошёл и написал его.")
        return
      }
      const updated = await updateListing(id, draft, profile.id, null)
      setNotice(updated.ok ? "Изменения записаны." : updated.message)
      return
    }
    const created = await createListing(draft, profile?.id ?? null, null)
    if (!created.ok) {
      setNotice(created.message)
      return
    }
    setNotice("Объявление опубликовано.")
    navigate("/market")
  }

  return (
    <form className="plaque mx-auto min-w-0 max-w-2xl space-y-4 overflow-x-clip p-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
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
