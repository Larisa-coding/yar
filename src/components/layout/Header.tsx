import { Heart, LogIn, Menu } from "lucide-react"
import { Link, useLocation } from "react-router-dom"
import { supabaseConfigured } from "../../lib/env"
import { useAuth } from "../../state/AuthProvider"
import { useSettings } from "../../state/SettingsProvider"

export const Header = ({ onMenu }: { onMenu: () => void }) => {
  const { settings } = useSettings()
  const { loading, signedIn, profile } = useAuth()
  const home = useLocation().pathname === "/"

  return (
    <header
      className={
        home
          ? "sticky top-0 z-20 border-b border-white/15 bg-[#061311]/40 backdrop-blur-md"
          : "sticky top-0 z-20 border-b border-line/10 bg-milk/80 backdrop-blur-xl"
      }
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="min-w-0" aria-label="На главную">
          <span className="font-display block break-words text-2xl font-medium leading-none tracking-normal text-ink sm:text-3xl">{settings.heroTitle}</span>
          <span className="mt-0.5 hidden text-sm leading-snug text-muted sm:block">{settings.heroSubtitle}</span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/favorites"
            className="grid h-12 w-12 place-items-center rounded-full border border-line/20 glass text-ink"
            aria-label="Избранное"
          >
            <Heart aria-hidden />
          </Link>
          {loading ? (
            <span className="grid h-12 min-w-12 place-items-center px-2 text-sm text-muted" aria-live="polite">
              …
            </span>
          ) : signedIn ? (
            <Link to="/profile" className="glass hidden h-12 items-center rounded-full border border-line/20 px-4 font-medium text-ink sm:inline-flex">
              {profile?.displayName || "Профиль"}
            </Link>
          ) : (
            <Link
              to="/auth"
              className="grid h-12 w-12 place-items-center rounded-full bg-pine text-milk sm:w-auto sm:px-5"
              aria-label="Войти"
            >
              <LogIn className="sm:hidden" aria-hidden />
              <span className="hidden sm:inline">Войти</span>
            </Link>
          )}
          <button
            type="button"
            className="grid h-12 w-12 place-items-center rounded-full border border-line/20 glass text-ink"
            aria-label="Открыть меню"
            onClick={onMenu}
          >
            <Menu aria-hidden />
          </button>
        </div>
      </div>
      {supabaseConfigured ? null : (
        <p className="border-t border-line/10 px-4 py-2 text-center text-sm text-muted">Локальный просмотр, база не подключена</p>
      )}
    </header>
  )
}
