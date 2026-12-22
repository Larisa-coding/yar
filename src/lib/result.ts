export type FailReason =
  | "not_configured"
  | "unauthenticated"
  | "forbidden"
  | "validation"
  | "capacity"
  | "error"

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; reason: FailReason; message: string }

export const ok = <T>(data: T): Result<T> => ({ ok: true, data })

export const fail = (reason: FailReason, message: string): Result<never> => ({
  ok: false,
  reason,
  message
})

export const messages = {
  notConfigured: "База не подключена. Ничего не сохранено и соседям не отправлено.",
  needAuth: "Нужен вход по электронной почте. Без входа действие не выполнено.",
  forbidden: "Недостаточно прав.",
  generic: "Не получилось сохранить. Проверьте соединение и попробуйте ещё раз."
}

const serverText = (error: { message?: string; details?: string | null; hint?: string | null }) =>
  [error.message, error.details, error.hint]
    .map((part) => part?.trim() ?? "")
    .filter((part) => part.length > 0)
    .join(" — ")

export const humanizeError = (error: { message?: string; code?: string; details?: string | null; hint?: string | null }) => {
  const text = error.message ?? ""
  const real = serverText(error)
  let friendly = ""
  if (error.code === "23505") friendly = "Такая запись уже есть."
  else if (text.includes("too_fast")) friendly = "Слишком часто. Подождите немного и отправьте снова."
  else if (text.includes("muted")) friendly = "Отправка сообщений временно ограничена."
  else if (text.includes("blocked")) friendly = "Учётная запись ограничена."
  else if (text.includes("capacity")) friendly = "Свободных мест больше нет."
  else if (text.includes("moderation_required")) friendly = "Публикация не прошла. Статус не сменился."
  else if (text.includes("consent_required")) friendly = "Чтобы показать карточку соседям, нужно согласие на публикацию."
  else if (text.includes("cannot_self_assign_admin")) friendly = "Назначить себе роль администратора нельзя."
  else if (text.includes("not_authenticated")) friendly = messages.needAuth
  else if (error.code === "unknown_table" || text.includes("не найдена") || text.includes("unknown_table")) {
    friendly = "В базе нет таблицы событий. Запись не сохранена, это не обрыв связи."
  } else if (text.includes("row-level security") || text.includes("permission denied") || error.code === "42501") {
    friendly = "База не пустила запись. Событие не сохранено."
  } else if (text.includes("JWT")) friendly = "Сессия не подошла. Войдите ещё раз."
  else if (text.includes("profile_about_len")) friendly = "Текст о себе слишком длинный: до 2000 знаков."
  else if (text.includes("profile_occupation_len")) friendly = "Текст о себе слишком длинный для соседнего поля. Карточка не сохранена."
  else if (text.includes("profile_name_len")) friendly = "Имя слишком длинное: до 80 знаков."
  else if (text.includes("profile_services_len")) friendly = "Текст услуг слишком длинный."
  else if (text.includes("violates check constraint") || text.includes("new row for relation")) {
    friendly = "Проверьте поля карточки. Сохранение не выполнено."
  }
  if (!real) return friendly || messages.generic
  if (!friendly) {
    if (/violates|constraint|new row for relation|duplicate key/i.test(real)) return messages.generic
    return real
  }
  if (friendly === real) return friendly
  if (/violates|constraint|new row for relation|duplicate key/i.test(real)) return friendly
  return `${friendly} ${real}`
}

export const fromSupabaseError = (error: {
  message?: string
  code?: string
  details?: string | null
  hint?: string | null
}): Result<never> => {
  const message = humanizeError(error)
  console.error(error)
  return fail(message.includes("Свободных мест больше нет.") ? "capacity" : "error", message)
}
