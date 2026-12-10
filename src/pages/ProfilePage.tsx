import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { VillageMap } from "../components/map/VillageMap"
import { Button } from "../components/ui/Button"
import { Field, FileField, TextArea, TextInput } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import type { ProfileDraft } from "../services/profileService"
import type { Street } from "../domain/models"
import { supabaseConfigured } from "../lib/env"
import { usePageTitle } from "../lib/usePageTitle"
import { deleteMyData, saveMyProfile } from "../services/profileService"
import { listStreets } from "../services/mapService"
import { smsAdapter } from "../services/smsAdapter"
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
  const { configured, loading, email, profile, privateProfile, refresh, signOut } = useAuth()
  const [draft, setDraft] = useState<ProfileDraft | null>(null)
  const [streets, setStreets] = useState<Street[]>([])
  const [notice, setNotice] = useState("")
  const [confirmDelete, setConfirmDelete] = useState("")
  const [file, setFile] = useState<File | null>(null)

  useEffect(() => {
    void listStreets().then((result) => {
      if (result.ok) setStreets(result.data)
    })
  }, [])

  useEffect(() => {
    if (!profile) return
    setDraft(draftFromProfile(profile, privateProfile?.phone ?? "", privateProfile?.houseNumber ?? ""))
  }, [profile, privateProfile])

  if (!configured) {
    return (
      <div className="glass space-y-3 p-5">
        <h1 className="text-4xl text-pine">Профиль</h1>
        <Notice tone="warn">База не подключена, войти и сохранить карточку нельзя.</Notice>
        <Link to="/auth" className="font-bold text-spruce">Страница входа</Link>
      </div>
    )
  }
  if (loading) return <Notice>Проверяем вход…</Notice>
  if (!email || !profile || !draft) {
    return (
      <div className="glass space-y-3 p-5">
        <h1 className="text-4xl text-pine">Профиль</h1>
        <Notice>Вы ещё не вошли. Карточка не создана.</Notice>
        <Link to="/auth" className="inline-flex min-h-12 items-center rounded-[18px] bg-pine px-5 font-bold text-milk">Войти</Link>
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
    const result = await saveMyProfile(profile.id, { ...draft, avatarUrl, onboardingCompleted: true })
    setNotice(result.ok ? "Карточка сохранена." : result.message)
    if (result.ok) await refresh()
  }

  const toggles: Array<[keyof ProfileDraft, string]> = [
    ["showName", "Показывать имя"],
    ["showStreet", "Показывать улицу"],
    ["showAbout", "Показывать рассказ о себе"],
    ["showServices", "Показывать услуги"],
    ["showAvatar", "Показывать фото"],
    ["showContacts", "Показывать способ связи"],
    ["openToChat", "Готов общаться"]
  ]

  return (
    <div className="glass mx-auto max-w-3xl space-y-5 p-5">
      <h1 className="text-4xl text-pine">Давайте познакомимся!</h1>
      <p>Расскажите немного о себе. Телефон и номер дома соседи не увидят.</p>
      {notice ? <Notice>{notice}</Notice> : null}
      <p>Почта входа: {email}</p>
      <Field label="Имя">
        <TextInput value={draft.displayName} onChange={(event) => patch({ displayName: event.target.value })} />
      </Field>
      <Field label="Чем занимаетесь">
        <TextInput value={draft.occupation} onChange={(event) => patch({ occupation: event.target.value })} />
      </Field>
      <Field label="О себе">
        <TextArea value={draft.about} onChange={(event) => patch({ about: event.target.value })} />
      </Field>
      <Field label="Услуги">
        <TextArea value={draft.services} onChange={(event) => patch({ services: event.target.value })} />
      </Field>
      <Field label="Умения через запятую">
        <TextInput value={draft.skills} onChange={(event) => patch({ skills: event.target.value })} />
      </Field>
      <Field label="Интересы через запятую">
        <TextInput value={draft.interests} onChange={(event) => patch({ interests: event.target.value })} />
      </Field>
      <Field label="Свободное время">
        <TextInput value={draft.freeTime} onChange={(event) => patch({ freeTime: event.target.value })} />
      </Field>
      <Field label="Чем можете быть полезны">
        <TextInput value={draft.howHelpful} onChange={(event) => patch({ howHelpful: event.target.value })} />
      </Field>
      <Field label="Способ связи, который можно показать">
        <TextInput value={draft.contactMethods} onChange={(event) => patch({ contactMethods: event.target.value })} />
      </Field>
      <Field label="Улица на схеме" hint={streets.length ? "Если вашей улицы нет, оставьте пустым." : "Председатель ещё не разметил улицы."}>
        <select className="min-h-12 w-full rounded-[18px] border border-line/30 bg-milk px-4" value={draft.streetId} onChange={(event) => patch({ streetId: event.target.value })}>
          <option value="">Не выбрана</option>
          {streets.map((street) => (
            <option key={street.id} value={street.id}>{street.name}</option>
          ))}
        </select>
      </Field>
      <Field label="Номер дома" hint="Скрыт. Его не видно ни соседям, ни в админке сайта.">
        <TextInput value={draft.houseNumber} onChange={(event) => patch({ houseNumber: event.target.value })} />
      </Field>
      <Field label="Телефон" hint={privateProfile?.phoneVerified ? "Телефон подтверждён." : "Код уходит только из бизнес-кабинета. Без ключа в проекте SMS не отправляются."}>
        <TextInput value={draft.phone} onChange={(event) => patch({ phone: event.target.value })} />
      </Field>
      <Button
        tone="quiet"
        onClick={() =>
          void smsAdapter.sendVerificationCode(draft.phone).then((result) => {
            setNotice(result.ok ? "Если кабинет принял номер, SMS уже уходит. Код действует 5 минут." : result.message)
          })
        }
      >
        Подтвердить телефон по SMS
      </Button>
      <FileField
        label="Фото"
        hint={supabaseConfigured ? "Необязательно." : "Файл не загрузится без базы."}
        accept="image/jpeg,image/png,image/webp"
        onFile={setFile}
      />
      <fieldset className="space-y-2 glass p-4">
        <legend className="px-2 font-extrabold">Что видят соседи</legend>
        {toggles.map(([key, label]) => (
          <label key={key} className="flex min-h-12 items-center gap-3">
            <input type="checkbox" checked={Boolean(draft[key])} onChange={(event) => patch({ [key]: event.target.checked })} />
            {label}
          </label>
        ))}
        <label className="flex min-h-12 items-center gap-3">
          <input type="checkbox" checked={draft.showOnMap} onChange={(event) => patch({ showOnMap: event.target.checked })} />
          Показывать приблизительную точку на карте
        </label>
      </fieldset>
      <div className="space-y-2">
        <p className="font-bold">Точка на карте</p>
        <p>Нажмите на карту рядом со своей улицей. Это не номер дома.</p>
        <VillageMap
          events={[]}
          neighbors={[]}
          streets={streets}
          houses={[]}
          mode={settings.mapMode}
          schemaUrl={settings.schemaImageUrl}
          schemaBounds={settings.schemaBounds}
          showEvents={false}
          showNew={false}
          showHomes={false}
          showServices={false}
          onMapClick={(lat, lng) => patch({ approximateMapLat: Number(lat.toFixed(5)), approximateMapLng: Number(lng.toFixed(5)) })}
        />
        <p>
          {draft.approximateMapLat && draft.approximateMapLng
            ? `Точка выбрана: ${draft.approximateMapLat}, ${draft.approximateMapLng}`
            : "Точка ещё не выбрана, на карте вас не будет."}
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
      <section className="space-y-3 glass p-4">
        <h2 className="text-2xl font-extrabold text-clay">Удалить профиль и мои данные</h2>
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
