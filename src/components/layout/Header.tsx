import { Bell, LogIn, Menu } from "lucide-react"
import { Link } from "react-router-dom"
import { supabaseConfigured } from "../../lib/env"
import { useAuth } from "../../state/AuthProvider"
import { useSettings } from "../../state/SettingsProvider"
import { MusicPlayer } from "../music/MusicPlayer"

export const Header = ({ onMenu }: { onMenu: () => void }) => {
  const { settings } = useSettings()
  const { email, profile } = useAuth()
  const unreadLabel = profile ? "Уведомления" : "Уведомления"

  return (
    <header className="sticky top-0 z-20 border-b border-sage/60 bg-milk">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="min-w-0" aria-label="На главную">
          <span className="block text-base font-extrabold leading-tight tracking-wide text-spruce sm:text-xl">СВЕТЛЫЙ ЯР</span>
          <span className="hidden text-base text-ink/70 sm:block">{settings.heroSubtitle}</span>
        </Link>
        <div className="flex items-center gap-2">
          <MusicPlayer enabled={settings.musicEnabled} trackUrl={settings.musicTrackUrl} />
          <Link
            to="/notifications"
            className="grid h-11 w-11 place-items-center rounded-full bg-white text-spruce"
            aria-label={unreadLabel}
          >
            <Bell aria-hidden />
          </Link>
          {email ? (
            <Link to="/profile" className="hidden rounded-full bg-white px-4 py-2 font-bold text-spruce sm:inline">
              {profile?.displayName || "Профиль"}
            </Link>
          ) : (
            <Link to="/auth" className="grid h-11 w-11 place-items-center rounded-full bg-spruce text-white sm:w-auto sm:px-4" aria-label="Войти">
              <LogIn className="sm:hidden" aria-hidden />
              <span className="hidden sm:inline">Войти</span>
            </Link>
          )}
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full bg-white text-spruce"
            aria-label="Открыть меню"
            onClick={onMenu}
          >
            <Menu aria-hidden />
          </button>
        </div>
      </div>
      {supabaseConfigured ? null : (
        <p className="bg-beige px-4 py-2 text-center text-base font-semibold">
          Локальный просмотр, база не подключена
        </p>
      )}
    </header>
  )
}
