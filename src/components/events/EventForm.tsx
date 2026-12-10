import type { FormEvent } from "react"
import type { EventDraft } from "../../domain/models"
import { readSchemePoint, storeSchemePoint } from "../../lib/schemePoint"
import type { FieldErrors } from "../../lib/validators"
import { SchemeBoard } from "../map/SchemeBoard"
import { Button } from "../ui/Button"
import { Field, TextInput } from "../ui/Field"
import { Notice } from "../ui/Notice"

type EventFormProps = {
  draft: EventDraft
  errors: FieldErrors
  notice: string
  noticeTone?: "info" | "warn" | "bad" | "ok"
  pending: boolean
  onChange: (patch: Partial<EventDraft>) => void
  onSubmit: () => void
}

export const EventForm = ({
  draft,
  errors,
  notice,
  noticeTone = "info",
  pending,
  onChange,
  onSubmit
}: EventFormProps) => {
  const pin = readSchemePoint(draft.placeLat, draft.placeLng)
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form className="plaque space-y-4 p-5" onSubmit={handleSubmit} noValidate>
      {notice ? <Notice tone={noticeTone}>{notice}</Notice> : null}
      <Field label="Название" error={errors.title}>
        <TextInput value={draft.title} maxLength={120} onChange={(event) => onChange({ title: event.target.value })} />
      </Field>
      <Field label="Коротко" hint="Необязательно." error={errors.description}>
        <TextInput value={draft.description} maxLength={280} onChange={(event) => onChange({ description: event.target.value })} />
      </Field>
      <Field label="Где" error={errors.locationText}>
        <TextInput value={draft.locationText} maxLength={160} onChange={(event) => onChange({ locationText: event.target.value })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Дата" hint="Можно не заполнять." error={errors.eventDate}>
          <TextInput type="date" value={draft.eventDate} onChange={(event) => onChange({ eventDate: event.target.value })} />
        </Field>
        <Field label="Время, Иркутск" error={errors.eventTime}>
          <TextInput type="time" value={draft.eventTime} onChange={(event) => onChange({ eventTime: event.target.value })} />
        </Field>
      </div>
      <div className="space-y-2">
        <p className="font-medium">Точка на схеме</p>
        <SchemeBoard
          pin={pin}
          onPick={(point) => {
            const stored = storeSchemePoint(point)
            onChange({ placeLat: stored.lat, placeLng: stored.lng })
          }}
        />
        <p>
          {draft.placeLat !== null && draft.placeLng !== null ? "Точка сохранена." : "Точка необязательна."}
        </p>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Публикуем…" : "Опубликовать"}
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
  streetId: "",
  placeLat: null,
  placeLng: null
})
