import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { VillageMap } from "../components/map/VillageMap"
import { Button } from "../components/ui/Button"
import { Field, FileField, TextArea, TextInput } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import type { ProfileDraft } from "../services/profileService"
import { supabaseConfigured } from "../lib/env"
import { usePageTitle } from "../lib/usePageTitle"
import { deleteMyData, saveMyProfile } from "../services/profileService"
import { uploadImage } from "../services/uploadService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"

const draftFromProfile = (profile: NonNullable<ReturnType<typeof useAuth>["profile"]>, phone: string, house: string): ProfileDraft => ({
  displayName: profile.displayName,
  about: profile.about,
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
  const { settings } = useSettings()
  const { configured, loading, signedIn, email, profile, privateProfile, profileError, refresh, signOut } = useAuth()
  const [draft, setDraft] = useState<ProfileDraft | null>(null)
  const [notice, setNotice] = useState("")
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
    setNotice(result.ok ? "Карточка сохранена." : result.message)
    if (result.ok) await refresh()
  }

  return (
    <div className="plaque mx-auto max-w-3xl space-y-5 p-5">
      <h1 className="text-4xl text-pine">Давайте познакомимся!</h1>
      <p>Имя, пара слов о себе и способ связи. Этого хватает, чтобы соседи вас нашли.</p>
      {notice ? <Notice>{notice}</Notice> : null}
      <p>Почта входа: {email || "Яндекс не передал адрес"}</p>
      <Field label="Имя">
        <TextInput value={draft.displayName} onChange={(event) => patch({ displayName: event.target.value })} />
      </Field>
      <Field label="О себе" hint="Свободный текст. «репетитор» попадёт в обучение, «мастер-классы» в творчество.">
        <TextArea value={draft.about || draft.occupation} onChange={(event) => patch({ about: event.target.value, occupation: event.target.value })} />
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
        <p className="font-medium">Точка на карте</p>
        <p>Необязательно. Нажмите на карту, если хотите показать примерное место.</p>
        <VillageMap
          events={[]}
          neighbors={[]}
          streets={[]}
          houses={[]}
          mode={settings.mapMode}
          schemaUrl={settings.schemaImageUrl}
          schemaBounds={settings.schemaBounds}
          showEvents={false}
          showNew={false}
          showHomes={false}
          showServices={false}
          onMapClick={(lat, lng) =>
            patch({ showOnMap: true, approximateMapLat: Number(lat.toFixed(5)), approximateMapLng: Number(lng.toFixed(5)) })
          }
        />
        <p>
          {draft.approximateMapLat && draft.approximateMapLng ? "Точка сохранена." : "Точки нет, на карте вас не будет."}
        </p>
      </div>
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={draft.consentPersonalData} onChange={(event) => patch({ consentPersonalData: event.target.checked })} />
        <span>Согласен на обработку персональных данных. {settings.privacyText}</span>
      </label>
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
