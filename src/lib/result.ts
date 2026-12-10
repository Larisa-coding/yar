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

export const humanizeError = (error: { message?: string; code?: string }) => {
  const text = error.message ?? ""
  if (error.code === "23505") return "Такая запись уже есть."
  if (text.includes("too_fast")) return "Слишком часто. Подождите немного и отправьте снова."
  if (text.includes("muted")) return "Отправка сообщений временно ограничена."
  if (text.includes("blocked")) return "Учётная запись ограничена."
  if (text.includes("capacity")) return "Свободных мест больше нет."
  if (text.includes("moderation_required")) return "Это действие доступно председателю. Статус сам не сменился."
  if (text.includes("consent_required")) return "Чтобы показать карточку соседям, нужно согласие на публикацию."
  if (text.includes("cannot_self_assign_admin")) return "Назначить себе роль администратора нельзя."
  if (text.includes("not_authenticated")) return messages.needAuth
  if (error.code === "unknown_table" || text.includes("не найдена") || text.includes("unknown_table")) {
    return "В базе нет таблицы событий. Запись не сохранена, это не обрыв связи."
  }
  if (text.includes("row-level security") || text.includes("permission denied") || error.code === "42501") {
    return "База не пустила запись. Событие не сохранено."
  }
  if (text.includes("JWT")) return "Сессия не подошла. Войдите ещё раз."
  return messages.generic
}

export const fromSupabaseError = (error: { message?: string; code?: string }): Result<never> => {
  const message = humanizeError(error)
  if (message === messages.generic) console.error(error)
  return fail(message === "Свободных мест больше нет." ? "capacity" : "error", message)
}
