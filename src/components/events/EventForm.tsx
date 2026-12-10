import type { FormEvent } from "react"
import type { EventDraft, Street } from "../../domain/models"
import type { FieldErrors } from "../../lib/validators"
import { useSettings } from "../../state/SettingsProvider"
import { Button } from "../ui/Button"
import { Field, FileField, SelectInput, TextArea, TextInput } from "../ui/Field"
import { Notice } from "../ui/Notice"

type EventFormProps = {
  draft: EventDraft
  errors: FieldErrors
  streets: Street[]
  notice: string
  noticeTone?: "info" | "warn" | "bad" | "ok"
  pending: boolean
  coverNote: string
  onChange: (patch: Partial<EventDraft>) => void
  onCover: (file: File | null) => void
  onSubmit: () => void
}

export const EventForm = ({
  draft,
  errors,
  streets,
  notice,
  noticeTone = "info",
  pending,
  coverNote,
  onChange,
  onCover,
  onSubmit
}: EventFormProps) => {
  const { settings } = useSettings()
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form className="glass space-y-4 p-5" onSubmit={handleSubmit} noValidate>
      {notice ? <Notice tone={noticeTone}>{notice}</Notice> : null}
      <Field label="Название" error={errors.title}>
        <TextInput value={draft.title} maxLength={120} onChange={(event) => onChange({ title: event.target.value })} />
      </Field>
      <Field label="Ваше имя на карточке" hint="Его увидят соседи. Карточку жителя это само не меняет." error={errors.authorName}>
        <TextInput value={draft.authorName} maxLength={80} onChange={(event) => onChange({ authorName: event.target.value })} />
      </Field>
      <Field label="Ваша улица" error={errors.authorStreet}>
        <TextInput value={draft.authorStreet} maxLength={120} onChange={(event) => onChange({ authorStreet: event.target.value })} />
      </Field>
      <Field label="Описание" error={errors.description}>
        <TextArea value={draft.description} maxLength={4000} onChange={(event) => onChange({ description: event.target.value })} />
      </Field>
      <Field label="Где встречаемся" error={errors.locationText}>
        <TextInput value={draft.locationText} maxLength={200} onChange={(event) => onChange({ locationText: event.target.value })} />
      </Field>
      <Field label="Улица на схеме" hint={streets.length ? "Необязательно. На карту попадёт только улица, которую нанёс председатель." : "Улицы посёлка ещё не размечены. Точка на карте не появится, пока нет схемы."}>
        <SelectInput value={draft.streetId} onChange={(event) => onChange({ streetId: event.target.value })}>
          <option value="">Без точки на карте</option>
          {streets.map((street) => (
            <option key={street.id} value={street.id}>
              {street.name}
            </option>
          ))}
        </SelectInput>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Дата" hint="Можно не заполнять: тогда напишем «дата уточняется»." error={errors.eventDate}>
          <TextInput type="date" value={draft.eventDate} onChange={(event) => onChange({ eventDate: event.target.value })} />
        </Field>
        <Field label="Время, Иркутск" error={errors.eventTime}>
          <TextInput type="time" value={draft.eventTime} onChange={(event) => onChange({ eventTime: event.target.value })} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Категория">
          <SelectInput value={draft.category} onChange={(event) => onChange({ category: event.target.value })}>
            <option value="">Без категории</option>
            {settings.eventCategories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Сколько мест" error={errors.capacity}>
          <TextInput inputMode="numeric" value={draft.capacity} onChange={(event) => onChange({ capacity: event.target.value })} />
        </Field>
      </div>
      <FileField label="Обложка" hint={coverNote} accept="image/jpeg,image/png,image/webp" onFile={onCover} />
      <Button type="submit" disabled={pending}>
        {pending ? "Отправляем…" : "Опубликовать событие"}
      </Button>
    </form>
  )
}

export const emptyEventDraft = (category = ""): EventDraft => ({
  title: "",
  authorName: "",
  authorStreet: "",
  description: "",
  locationText: "",
  eventDate: "",
  eventTime: "",
  category,
  capacity: "",
  streetId: ""
})
