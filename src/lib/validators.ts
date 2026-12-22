import type { EventDraft, ListingDraft } from "../domain/models"

export type FieldErrors = Record<string, string>

const hasErrors = (errors: FieldErrors) => Object.keys(errors).length > 0

export const firstError = (errors: FieldErrors) => Object.values(errors)[0] ?? ""

export const validateEventDraft = (draft: EventDraft, phoneRequired = false): FieldErrors => {
  const errors: FieldErrors = {}
  const title = draft.title.trim()
  const authorName = draft.authorName.trim()
  const authorStreet = draft.authorStreet.trim()
  const description = draft.description.trim()
  const locationText = draft.locationText.trim()

  if (title.length < 1) errors.title = "Напишите название."
  else if (title.length > 120) errors.title = "Название нужно короче 120 букв."
  if (authorName.length > 80) errors.authorName = "Имя слишком длинное."
  if (authorStreet.length > 120) errors.authorStreet = "Название улицы слишком длинное."
  if (description.length > 280) errors.description = "Короткий текст, до 280 знаков."
  if (locationText.length > 160) errors.locationText = "Место нужно описать короче."
  if (draft.eventTime && !draft.eventDate) errors.eventTime = "Время можно указать вместе с датой."
  if (draft.eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(draft.eventDate)) {
    errors.eventDate = "Дата не похожа на календарную."
  }
  if (draft.capacity.trim()) {
    const value = Number(draft.capacity)
    if (!Number.isInteger(value) || value < 1 || value > 500) {
      errors.capacity = "Число мест — целое от 1 до 500, либо оставьте поле пустым."
    }
  }
  const phone = draft.contactPhone.trim()
  if (phoneRequired && !phone) errors.contactPhone = "Напишите телефон для связи."
  else if (phone && (phone.length < 5 || phone.length > 32)) errors.contactPhone = "Телефон выглядит неполным."
  if (draft.price.trim()) {
    const text = draft.price.trim().replace(/\s/g, "").replace(",", ".")
    const value = Number(text)
    if (!/^\d+(\.\d{1,2})?$/.test(text) || !Number.isFinite(value) || value > 100000000) {
      errors.price = "Стоимость — число без минуса, либо оставьте поле пустым."
    }
  }
  const hasLat = draft.placeLat !== null
  const hasLng = draft.placeLng !== null
  if (hasLat !== hasLng) errors.place = "Точка на карте ставится парой координат."
  if (
    hasLat &&
    hasLng &&
    (draft.placeLat! < -90 || draft.placeLat! > 90 || draft.placeLng! < -180 || draft.placeLng! > 180)
  ) {
    errors.place = "Точка на карте вышла за края."
  }
  return errors
}

export const eventDraftHasErrors = (draft: EventDraft) => hasErrors(validateEventDraft(draft))

export const validateListingDraft = (draft: ListingDraft): FieldErrors => {
  const errors: FieldErrors = {}
  if (draft.title.trim().length < 1) errors.title = "Напишите, что предлагаете или ищете."
  else if (draft.title.trim().length > 120) errors.title = "Заголовок слишком длинный."
  if (draft.description.trim().length > 200) errors.description = "Описание короче: до 200 знаков."
  const phone = draft.contactMethod.trim()
  if (!phone || phone.toLowerCase() === "договоримся") errors.contactMethod = "Напишите телефон для связи."
  else if (phone.length < 5 || phone.length > 32) errors.contactMethod = "Телефон выглядит неполным."
  if (draft.price.trim()) {
    const value = Number(draft.price.replace(",", "."))
    if (!Number.isFinite(value) || value < 0 || value > 100000000) {
      errors.price = "Цена — число без минуса, либо оставьте поле пустым."
    }
  }
  return errors
}

export const validateProfileDraft = (draft: {
  displayName: string
  about: string
  phone: string
  houseNumber: string
  profilePublished: boolean
  consentPersonalData: boolean
  showOnMap: boolean
  hasMapPoint: boolean
}) => {
  const errors: FieldErrors = {}
  if (draft.displayName.trim().length < 2) errors.displayName = "Напишите, как к вам обращаться."
  if (draft.displayName.trim().length > 80) errors.displayName = "Имя слишком длинное: до 80 знаков."
  if (draft.about.trim().length > 2000) errors.about = "Текст о себе слишком длинный: до 2000 знаков."
  if (draft.houseNumber.trim().length > 20) errors.houseNumber = "Номер дома слишком длинный."
  if (draft.phone.trim() && (draft.phone.trim().length < 5 || draft.phone.trim().length > 32)) {
    errors.phone = "Телефон выглядит неполным."
  }
  if (draft.profilePublished && !draft.consentPersonalData) {
    errors.consent = "Публичная карточка включается только вместе с согласием."
  }
  if (draft.showOnMap && !draft.hasMapPoint) {
    errors.map = "Сначала поставьте приблизительную точку на своей улице."
  }
  return errors
}

export const splitCommaList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.length <= 40)
    .slice(0, 20)

export const validateChatMessage = (value: string) => {
  const message = value.trim()
  if (message.length < 1) return "Напишите сообщение."
  if (message.length > 1000) return "Сообщение длиннее 1000 знаков."
  return ""
}

export const validateReport = (value: string) => {
  const reason = value.trim()
  if (reason.length < 5) return "Опишите, что не так, хотя бы в нескольких словах."
  if (reason.length > 1000) return "Жалоба слишком длинная."
  return ""
}
