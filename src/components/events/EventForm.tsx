import { useEffect, useRef, type FormEvent } from "react"
import type { EventDraft } from "../../domain/models"
import { lightHaptic } from "../../lib/haptic"
import { readSchemePoint, storeSchemePoint } from "../../lib/schemePoint"
import type { FieldErrors } from "../../lib/validators"
import { eventTones } from "../../lib/eventTone"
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
  showBrief?: boolean
  phoneRequired?: boolean
  onChange: (patch: Partial<EventDraft>) => void
  onSubmit: () => void
}

export const EventForm = ({
  draft,
  errors,
  notice,
  noticeTone = "info",
  pending,
  showBrief = true,
  phoneRequired = true,
  onChange,
  onSubmit
}: EventFormProps) => {
  const pin = readSchemePoint(draft.placeLat, draft.placeLng)
  const noticeRef = useRef<HTMLDivElement>(null)
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    lightHaptic("tap")
    onSubmit()
  }

  useEffect(() => {
    if (!notice) return
    noticeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" })
  }, [notice, errors])

  return (
    <form className="plaque min-w-0 max-w-full space-y-4 overflow-x-clip p-5" onSubmit={handleSubmit} noValidate>
      <div className="space-y-2">
        <p className="font-medium">Цвет</p>
        <div className="flex flex-wrap gap-2">
          {eventTones.map((tone) => (
            <button
              key={tone.id}
              type="button"
              aria-label={tone.label}
              aria-pressed={draft.accent === tone.id}
              className={`h-9 w-9 rounded-full border ${draft.accent === tone.id ? "ring-2 ring-white/80" : "border-white/40"}`}
              style={{ background: tone.dot, borderColor: tone.line }}
              onClick={() => onChange({ accent: tone.id })}
            />
          ))}
        </div>
      </div>
      <Field label="Название" error={errors.title}>
        <TextInput value={draft.title} maxLength={120} onChange={(event) => onChange({ title: event.target.value })} />
      </Field>
      {showBrief ? (
        <Field label="Коротко" hint="Необязательно." error={errors.description}>
          <TextInput value={draft.description} maxLength={280} onChange={(event) => onChange({ description: event.target.value })} />
        </Field>
      ) : null}
      <Field label="Где" error={errors.locationText}>
        <TextInput value={draft.locationText} maxLength={160} onChange={(event) => onChange({ locationText: event.target.value })} />
      </Field>
      <Field
        label="Телефон для связи"
        hint={phoneRequired ? "Чтобы можно было связаться и утвердить время и место." : "Необязательно: если пусто, на событии будет телефон из профиля."}
        error={errors.contactPhone}
      >
        <TextInput
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required={phoneRequired}
          aria-label="Телефон для связи"
          value={draft.contactPhone}
          maxLength={32}
          onChange={(event) => onChange({ contactPhone: event.target.value })}
        />
      </Field>
      <div className="date-time-row min-w-0 gap-3">
        <Field label="Дата" error={errors.eventDate}>
          <TextInput type="date" value={draft.eventDate} onChange={(event) => onChange({ eventDate: event.target.value })} />
        </Field>
        <Field label="Время, Иркутск" error={errors.eventTime}>
          <TextInput type="time" value={draft.eventTime} onChange={(event) => onChange({ eventTime: event.target.value })} />
        </Field>
      </div>
      <p className="-mt-2 text-base leading-snug text-muted">Можно не заполнять.</p>
      <Field label="Стоимость, ₽" hint="Необязательно." error={errors.price}>
        <TextInput
          inputMode="decimal"
          value={draft.price}
          maxLength={12}
          aria-label="Стоимость в рублях"
          onChange={(event) => onChange({ price: event.target.value })}
        />
      </Field>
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
      {notice ? (
        <div ref={noticeRef}>
          <Notice tone={noticeTone}>{notice}</Notice>
        </div>
      ) : null}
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
  price: "",
  category,
  capacity: "",
  streetId: "",
  placeLat: null,
  placeLng: null,
  accent: "plaster",
  contactPhone: ""
})
