import { useEffect, type ReactNode } from "react"
import { cn } from "../../lib/cn"
import { confirmHaptic } from "../../lib/haptic"

const settled =
  /^(Вы записаны|Запись снята|Ответ сохранён|Фото удалено|Фото добавлено|Убрали из избранного|Добавили в избранное|Отметка избранного сохранена|Объявление снято|Объявление опубликовано|Отметили прочитанными|Настройки уведомлений сохранены|Изменения записаны|Событие опубликовано|Событие записано|Карточка сохранена|Данные удалены|Вы вошли|Вы вышли|Если адрес принят)/

const tones = {
  info: "glass border-line/15 text-ink",
  warn: "border-line/15 bg-mist text-ink",
  bad: "glass border-clay/40 text-clay",
  ok: "glass border-spruce/40 text-ink"
}

export const Notice = ({
  tone = "info",
  children
}: {
  tone?: keyof typeof tones
  children: ReactNode
}) => {
  const text = typeof children === "string" ? children.trim() : ""

  useEffect(() => {
    if (!settled.test(text)) return
    confirmHaptic(text)
  }, [text])

  return (
    <div role="status" className={cn("rounded-xl border px-4 py-3 text-base leading-relaxed", tones[tone])}>
      {children}
    </div>
  )
}
