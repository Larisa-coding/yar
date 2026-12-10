import { useEffect, useState, type FormEvent } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Field, TextInput } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import type { ListingDraft } from "../domain/models"
import { supabaseConfigured } from "../lib/env"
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

export const ListingFormPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [draft, setDraft] = useState<ListingDraft>(emptyDraft)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [notice, setNotice] = useState("")
  usePageTitle(id ? "Изменить объявление" : "Новое объявление")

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
        price: "",
        streetId: "",
        streetLabel: "",
        contactMethod: item.contactMethod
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
    if (!supabaseConfigured || !profile) {
      setNotice(supabaseConfigured ? "Нужен вход. Объявление не сохранено." : "База не подключена. Объявление не сохранено.")
      return
    }
    if (id) {
      const updated = await updateListing(id, draft, profile.id, null)
      setNotice(updated.ok ? "Изменения записаны." : updated.message)
      return
    }
    const created = await createListing(draft, profile.id, null)
    if (!created.ok) {
      setNotice(created.message)
      return
    }
    setNotice("Объявление опубликовано.")
    navigate("/market")
  }

  return (
    <form className="plaque mx-auto max-w-2xl space-y-4 p-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <h1 className="text-4xl text-pine">{id ? "Изменить объявление" : "Новое объявление"}</h1>
      {notice ? <Notice>{notice}</Notice> : null}
      <Field label="Название" error={errors.title}>
        <TextInput value={draft.title} maxLength={120} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
      </Field>
      <Field label="Коротко" error={errors.description}>
        <TextInput value={draft.description} maxLength={200} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
      </Field>
      <Field label="Как связаться" error={errors.contactMethod}>
        <TextInput value={draft.contactMethod} maxLength={160} onChange={(event) => setDraft({ ...draft, contactMethod: event.target.value })} />
      </Field>
      <Button type="submit">Опубликовать</Button>
    </form>
  )
}
