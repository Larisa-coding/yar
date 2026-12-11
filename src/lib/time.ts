export const TIMEZONE = "Asia/Irkutsk"

export const irkutskToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(now)

export const irkutskClock = (iso: string) =>
  new Intl.DateTimeFormat("ru-RU", {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(iso))

export const formatMonthTitle = (year: number, month: number) =>
  new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC",
    month: "long",
    year: "numeric"
  }).format(new Date(Date.UTC(year, month - 1, 1)))

export const formatCivilDate = (isoDate: string) => {
  const [year, month, day] = isoDate.split("-").map(Number)
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC",
    day: "numeric",
    month: "long"
  }).format(new Date(Date.UTC(year, month - 1, day, 12)))
}

export const eventHasPassed = (
  event: { eventDate: string | null; eventTime: string | null; dateIsConfirmed: boolean },
  now = new Date()
) => {
  if (!event.eventDate || !event.dateIsConfirmed) return false
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now)
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ""
  const today = `${pick("year")}-${pick("month")}-${pick("day")}`
  if (event.eventDate < today) return true
  if (event.eventDate > today) return false
  const clock = event.eventTime?.slice(0, 5) || "23:59"
  return `${pick("hour")}:${pick("minute")}` >= clock
}

export const formatEventWhen = (event: {
  eventDate: string | null
  eventTime: string | null
  dateIsConfirmed: boolean
}) => {
  if (!event.eventDate || !event.dateIsConfirmed) return ""
  const date = formatCivilDate(event.eventDate)
  if (!event.eventTime) return date
  return `${date}, ${event.eventTime.slice(0, 5)} (Иркутск)`
}

export const addMonths = (year: number, month: number, delta: number) => {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1))
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 }
}

export const currentMonthInIrkutsk = (now = new Date()) => {
  const today = irkutskToday(now)
  const [year, month] = today.split("-").map(Number)
  return { year, month }
}
