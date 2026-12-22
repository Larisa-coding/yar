import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { SchemeBoard } from "../components/map/SchemeBoard"
import { Button } from "../components/ui/Button"
import { Modal } from "../components/ui/Modal"
import { Field, FileField, TextArea, TextInput } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import { legalDocs } from "../content/legalDocs"
import type { ProfileDraft } from "../services/profileService"
import { supabaseConfigured } from "../lib/env"
import { readSchemePoint, storeSchemePoint } from "../lib/schemePoint"
import { usePageTitle } from "../lib/usePageTitle"
import { firstError, validateProfileDraft, type FieldErrors } from "../lib/validators"
import { deleteMyData, saveMyProfile } from "../services/profileService"
import { uploadImage } from "../services/uploadService"
import { useAuth } from "../state/AuthProvider"

const draftFromProfile = (profile: NonNullable<ReturnType<typeof useAuth>["profile"]>, phone: string, house: string): ProfileDraft => ({
  displayName: profile.displayName,
  about: profile.about || profile.occupation,
  occupation: profile.occupation,
  skills: profile.skills.join(", "),
  interests: profile.interests.join(", "),
  services: profile.services,
  freeTime: profile.freeTime,
  howHelpful: profile.howHelpful,
  contactMethods: profile.contactMethods,
  openToChat: profile.openToChat,
  showOnMap: profile.showOnMap,
  showStreet: profile.showStreet,
  showAvatar: profile.showAvatar,
  showAbout: profile.showAbout,
  showServices: profile.showServices,
  showName: profile.showName,
  showContacts: profile.showContacts,
  streetId: profile.streetId ?? "",
  approximateMapLat: profile.approximateMapLat,
  approximateMapLng: profile.approximateMapLng,
  profilePublished: profile.profilePublished,
  consentPersonalData: profile.consentPersonalData,
  onboardingCompleted: true,
  houseNumber: house,
  phone,
  avatarUrl: profile.avatarUrl
})

export const ProfilePage = () => {
  usePageTitle("Профиль")
  const { configured, loading, signedIn, email, profile, privateProfile, profileError, refresh, signOut } = useAuth()
  const [docsOpen, setDocsOpen] = useState(false)
  const [openDocId, setOpenDocId] = useState<string | null>(null)
  const openDoc = legalDocs.find((doc) => doc.id === openDocId) ?? null
  const [draft, setDraft] = useState<ProfileDraft | null>(null)
  const [notice, setNotice] = useState("")
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [confirmDelete, setConfirmDelete] = useState("")
  const [file, setFile] = useState<File | null>(null)

  useEffect(() => {
    if (!profile) return
    setDraft(draftFromProfile(profile, privateProfile?.phone ?? "", privateProfile?.houseNumber ?? ""))
  }, [profile, privateProfile])

  if (!configured) {
    return (
      <div className="plaque space-y-3 p-5">
        <h1 className="text-4xl text-pine">Профиль</h1>
        <Notice tone="warn">База не подключена, войти и сохранить карточку нельзя.</Notice>
        <Link to="/auth" className="font-medium text-spruce">Страница входа</Link>
      </div>
    )
  }
  if (loading) return <Notice>Проверяем вход…</Notice>
  if (!signedIn) {
    return (
      <div className="plaque space-y-3 p-5">
        <h1 className="text-4xl text-pine">Профиль</h1>
        <Notice>Вы ещё не вошли. Карточка не создана.</Notice>
        <Link to="/auth" className="inline-flex min-h-14 items-center rounded-full bg-pine px-5 font-medium text-milk">Войти</Link>
      </div>
    )
  }
  if (!profile || !draft) {
    return (
      <div className="plaque space-y-3 p-5">
        <h1 className="text-4xl text-pine">Профиль</h1>
        <Notice>{profileError || "Сессия есть, карточку создать не удалось. Сохранение не начато."}</Notice>
        <Button type="button" onClick={() => void refresh()}>Повторить</Button>
      </div>
    )
  }

  const patch = (partial: Partial<ProfileDraft>) => setDraft({ ...draft, ...partial })

  const handleSave = async () => {
    const errors = validateProfileDraft({
      displayName: draft.displayName,
      about: draft.about,
      phone: draft.phone,
      houseNumber: draft.houseNumber,
      profilePublished: draft.profilePublished,
      consentPersonalData: draft.consentPersonalData,
      showOnMap: draft.showOnMap,
      hasMapPoint: draft.approximateMapLat !== null && draft.approximateMapLng !== null
    })
    setFieldErrors(errors)
    if (firstError(errors)) {
      setNotice(errors.displayName || errors.about ? "" : firstError(errors))
      return
    }
    let avatarUrl = draft.avatarUrl
    if (file) {
      const uploaded = await uploadImage("avatars", file)
      if (!uploaded.ok) {
        setNotice(uploaded.message)
        return
      }
      avatarUrl = uploaded.data
    }
    const result = await saveMyProfile(profile.id, {
      ...draft,
      avatarUrl,
      onboardingCompleted: true,
      showName: true,
      showAbout: true,
      showServices: true,
      showContacts: true
    })
    if (!result.ok) {
      if (result.message.includes("о себе")) {
        setFieldErrors({ about: result.message })
        setNotice("")
        return
      }
      if (result.message.includes("Имя")) {
        setFieldErrors({ displayName: result.message })
        setNotice("")
        return
      }
      setNotice(result.message)
      return
    }
    setFieldErrors({})
    setNotice("Карточка сохранена.")
    await refresh()
  }

  return (
    <div className="plaque mx-auto max-w-3xl space-y-5 p-5">
      <h1 className="text-4xl text-pine">Давайте познакомимся!</h1>
      <p>Имя, пара слов о себе и способ связи. Этого хватает, чтобы соседи вас нашли.</p>
      {notice ? <Notice>{notice}</Notice> : null}
      <p>Почта входа: {email || "Яндекс не передал адрес"}</p>
      <Field label="Имя" error={fieldErrors.displayName}>
        <TextInput value={draft.displayName} maxLength={80} onChange={(event) => patch({ displayName: event.target.value })} />
      </Field>
      <Field label="О себе" hint="Списком через запятую или обычным текстом." error={fieldErrors.about}>
        <TextArea value={draft.about} onChange={(event) => patch({ about: event.target.value })} />
      </Field>
      <Field label="Как связаться">
        <TextInput value={draft.contactMethods} onChange={(event) => patch({ contactMethods: event.target.value })} />
      </Field>
      <FileField
        label="Фото"
        hint={supabaseConfigured ? "Необязательно." : "Файл не загрузится без базы."}
        accept="image/jpeg,image/png,image/webp"
        onFile={setFile}
      />
      <div className="space-y-2">
        <p className="font-medium">Где вы живёте</p>
        <p>Необязательно. Ткните точку на схеме, если хотите её показать.</p>
        <SchemeBoard
          pin={readSchemePoint(draft.approximateMapLat, draft.approximateMapLng)}
          onPick={(point) => {
            const stored = storeSchemePoint(point)
            patch({ showOnMap: true, approximateMapLat: stored.lat, approximateMapLng: stored.lng })
          }}
        />
        <p>
          {draft.approximateMapLat && draft.approximateMapLng ? "Точка сохранена." : "Точки нет, на карте вас не будет."}
        </p>
      </div>
      <div className="space-y-3">
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={draft.consentPersonalData} onChange={(event) => patch({ consentPersonalData: event.target.checked })} />
          <span>Согласие с правовыми документами.</span>
        </label>
        <button
          type="button"
          className="font-medium text-spruce underline underline-offset-4"
          aria-expanded={docsOpen}
          onClick={() => setDocsOpen((open) => !open)}
        >
          Правовые документы
        </button>
        {docsOpen ? (
          <ul className="space-y-2">
            {legalDocs.map((doc) => (
              <li key={doc.id}>
                <button
                  type="button"
                  className="text-left font-medium text-spruce underline underline-offset-4"
                  onClick={() => setOpenDocId(doc.id)}
                >
                  {doc.title}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <Modal title={openDoc?.title ?? "Правовые документы"} open={Boolean(openDoc)} wide onClose={() => setOpenDocId(null)}>
        <div className="space-y-3 text-base leading-relaxed">
          {openDoc?.paragraphs.map((paragraph, index) => (
            <p key={`${openDoc.id}-${index}`}>{paragraph}</p>
          ))}
        </div>
      </Modal>
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={draft.profilePublished}
          onChange={(event) => patch({ profilePublished: event.target.checked })}
        />
        <span>Показать карточку в «Наших соседях». Без согласия она не опубликуется.</span>
      </label>
      <Button onClick={() => void handleSave()}>Сохранить карточку</Button>
      <section className="space-y-3 plaque p-4">
        <h2 className="text-2xl font-medium text-clay">Удалить профиль и мои данные</h2>
        <p>Напишите УДАЛИТЬ, если правда хотите стереть карточку, события, сообщения и объявления.</p>
        <TextInput value={confirmDelete} onChange={(event) => setConfirmDelete(event.target.value)} />
        <Button
          tone="danger"
          onClick={() => {
            if (confirmDelete !== "УДАЛИТЬ") {
              setNotice("Чтобы удалить данные, введите слово УДАЛИТЬ. Пока ничего не стёрто.")
              return
            }
            void deleteMyData().then(async (result) => {
              if (!result.ok) {
                setNotice(result.message)
                return
              }
              await signOut()
              setNotice("Данные удалены, сессия закрыта.")
            })
          }}
        >
          Удалить навсегда
        </Button>
        <Button tone="quiet" onClick={() => void signOut().then((error) => setNotice(error || "Вы вышли."))}>Выйти</Button>
      </section>
    </div>
  )
}
