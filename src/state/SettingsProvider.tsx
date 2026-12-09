import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { defaultSettings } from "../content/defaults"
import type { SiteSettings } from "../domain/models"
import { loadSettings } from "../services/settingsService"

type SettingsValue = {
  settings: SiteSettings
  ready: boolean
  error: string
  reload: () => Promise<void>
}

const SettingsContext = createContext<SettingsValue | null>(null)

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState("")

  const reload = async () => {
    const result = await loadSettings()
    if (result.ok) {
      setSettings(result.data)
      setError("")
    } else {
      setError(result.message)
    }
    setReady(true)
  }

  useEffect(() => {
    void reload()
  }, [])

  const value = useMemo(() => ({ settings, ready, error, reload }), [settings, ready, error])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export const useSettings = () => {
  const value = useContext(SettingsContext)
  if (!value) throw new Error("Настройки читаются только внутри приложения")
  return value
}
