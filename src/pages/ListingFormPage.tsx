import { useEffect, useState, type FormEvent } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Field, FileField, SelectInput, TextArea, TextInput } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import type { ListingDraft, Street } from "../domain/models"
import { supabaseConfigured } from "../lib/env"
import { usePageTitle } from "../lib/usePageTitle"
import { validateListingDraft, type FieldErrors } from "../lib/validators"
import { createListing, listMyListings, updateListing } from "../services/listingService"
import { listStreets } from "../services/mapService"
import { uploadImage } from "../services/uploadService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"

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
  const { settings } = useSettings()
  const [draft, setDraft] = useState<ListingDraft>(emptyDraft)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [streets, setStreets] = useState<Street[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [notice, setNotice] = useState("")
  usePageTitle(id ? "Изменить объявление" : "Новое объявление")

  useEffect(() => {
    void listStreets().then((result) => {
      if (result.ok) setStreets(result.data)
    })
  }, [])

  useEffect(() => {
    if (!id || !profile) return
    void listMyListings(profile.id).then((result) => {
      if (!result.ok) return
      const item = result.data.find((entry) => entry.id === id)
      if (!item) return
      setImageUrl(item.imageUrl)
      setDraft({
        title: item.title,
        description: item.description,
        category: item.category,
        price: item.price === null ? "" : String(item.price),
        streetId: item.streetId ?? "",
        streetLabel: item.streetName ?? "",
        contactMethod: item.contactMethod
      })
    })
  }, [id, profile])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const next = validateListingDraft(draft)
    setErrors(next)
    if (Object.keys(next).length > 0) {
      setNotice("Проверьте поля. Объявление не отправлено.")
      return
    }
    if (!supabaseConfigured || !profile) {
      setNotice(supabaseConfigured ? "Нужен вход. Объявление не отправлено." : "База не подключена. Объявление не сохранено.")
      return
    }
    let nextImage = imageUrl
    if (file) {
      const uploaded = await uploadImage("listings", file)
      if (!uploaded.ok) {
        setNotice(uploaded.message)
        return
      }
      nextImage = uploaded.data
    }
    if (id) {
      const updated = await updateListing(id, draft, profile.id, nextImage)
      setNotice(updated.ok ? "Изменения записаны." : updated.message)
      return
    }
    const created = await createListing(draft, profile.id, nextImage)
    if (!created.ok) {
      setNotice(created.message)
      return
    }
    setNotice("Объявление отправлено на проверку. В ленте его ещё нет.")
    navigate("/market")
  }

  return (
    <form className="mx-auto max-w-2xl space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <h1 className="text-4xl font-extrabold text-spruce">{id ? "Изменить объявление" : "Новое объявление"}</h1>
      {notice ? <Notice>{notice}</Notice> : null}
      <Field label="Название" error={errors.title}>
        <TextInput value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
      </Field>
      <Field label="Описание" error={errors.description}>
        <TextArea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
      </Field>
      <Field label="Категория" error={errors.category}>
        <SelectInput value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
          {settings.listingCategories.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </SelectInput>
      </Field>
      <Field label="Цена" hint="Можно не указывать." error={errors.price}>
        <TextInput inputMode="decimal" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} />
      </Field>
      <Field label="Улица словами" hint="Телефон из профиля сам не подставится.">
        <TextInput value={draft.streetLabel} onChange={(event) => setDraft({ ...draft, streetLabel: event.target.value })} />
      </Field>
      <Field label="Улица на схеме">
        <SelectInput value={draft.streetId} onChange={(event) => setDraft({ ...draft, streetId: event.target.value })}>
          <option value="">Не выбрана</option>
          {streets.map((street) => (
            <option key={street.id} value={street.id}>{street.name}</option>
          ))}
        </SelectInput>
      </Field>
      <Field label="Как связаться" error={errors.contactMethod}>
        <TextInput value={draft.contactMethod} onChange={(event) => setDraft({ ...draft, contactMethod: event.target.value })} />
      </Field>
      <FileField
        label="Фото"
        hint={supabaseConfigured ? "До 5 МБ, JPEG, PNG или WebP." : "Файл сейчас не загружается: нет базы."}
        accept="image/jpeg,image/png,image/webp"
        onFile={setFile}
      />
      <Button type="submit">Сохранить объявление</Button>
    </form>
  )
}
