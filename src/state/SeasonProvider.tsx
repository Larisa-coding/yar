import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { useSettings } from "./SettingsProvider"

type SeasonChoice = "site" | "winter" | "summer"

type SeasonValue = {
  season: "winter" | "summer"
  choice: SeasonChoice
  setChoice: (choice: SeasonChoice) => void
}

const SeasonContext = createContext<SeasonValue | null>(null)
const storageKey = "sy-season"

const readChoice = (): SeasonChoice => {
  const saved = localStorage.getItem(storageKey)
  return saved === "winter" || saved === "summer" || saved === "site" ? saved : "site"
}

export const SeasonProvider = ({ children }: { children: ReactNode }) => {
  const { settings } = useSettings()
  const [choice, setChoiceState] = useState<SeasonChoice>(readChoice)
  const season = choice === "site" ? settings.seasonTheme : choice

  const setChoice = (next: SeasonChoice) => {
    setChoiceState(next)
    localStorage.setItem(storageKey, next)
  }

  useEffect(() => {
    document.documentElement.dataset.season = season
  }, [season])

  const value = useMemo(() => ({ season, choice, setChoice }), [season, choice])
  return <SeasonContext.Provider value={value}>{children}</SeasonContext.Provider>
}

export const useSeason = () => {
  const value = useContext(SeasonContext)
  if (!value) throw new Error("Тема читается только внутри приложения")
  return value
}
