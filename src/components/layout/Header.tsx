import { Bell, LogIn, Menu } from "lucide-react"
import { Link } from "react-router-dom"
import { supabaseConfigured } from "../../lib/env"
import { useAuth } from "../../state/AuthProvider"
import { useSettings } from "../../state/SettingsProvider"

export const Header = ({ onMenu }: { onMenu: () => void }) => {
  const { settings } = useSettings()
  const { loading, signedIn, profile } = useAuth()
  const unreadLabel = profile ? "Уведомления" : "Уведомления"

  return (
    <header className="sticky top-0 z-20 border-b border-line/20 bg-milk/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-4">
        <Link to="/" className="min-w-0 shrink" aria-label="На главную">
          <span className="block truncate font-display text-sm tracking-tight text-ink sm:text-base">СВЕТЛЫЙ ЯР</span>
          <span className="hidden truncate text-sm text-muted sm:block">{settings.heroSubtitle}</span>
        </Link>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            to="/notifications"
            className="grid h-11 w-11 place-items-center rounded-[18px] border border-line/30 bg-white text-ink hover:-translate-y-0.5"
            aria-label={unreadLabel}
          >
            <Bell aria-hidden />
          </Link>
          {loading ? (
            <span className="grid h-11 min-w-11 place-items-center px-2 text-sm text-muted" aria-live="polite">
              …
            </span>
          ) : signedIn ? (
            <Link to="/profile" className="hidden border border-line/20 bg-white px-4 py-2 font-semibold tracking-tight text-ink sm:inline">
              {profile?.displayName || "Профиль"}
            </Link>
          ) : (
            <Link to="/auth" className="grid h-11 w-11 place-items-center rounded-[18px] bg-pine text-milk hover:-translate-y-0.5 sm:w-auto sm:px-4" aria-label="Войти">
              <LogIn className="sm:hidden" aria-hidden />
              <span className="hidden sm:inline">Войти</span>
            </Link>
          )}
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-[18px] border border-line/30 bg-white text-ink hover:-translate-y-0.5"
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
