import { useEffect } from "react"

export const usePageTitle = (title: string) => {
  useEffect(() => {
    document.title = title === "Главная" ? "Светлый Яр — наши соседи" : `${title} — Светлый Яр`
  }, [title])
}
