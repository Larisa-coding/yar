import { X } from "lucide-react"
import { Link } from "react-router-dom"
import { useAuth } from "../../state/AuthProvider"
import { useSettings } from "../../state/SettingsProvider"

const itemClass = "rounded-xl px-3 py-2.5 font-sans text-xl font-normal leading-snug text-[#f8fbf6] hover:bg-white/10"

export const MenuDrawer = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { settings } = useSettings()
  const { loading, signedIn, email } = useAuth()
  if (!open) return null

  const top = [
    { to: "/events", label: "События" },
    settings.sections.market ? { to: "/market", label: "Куплю-продам" } : null,
    settings.sections.help ? { to: "/help", label: "Где нужна помощь" } : null,
    settings.sections.map ? { to: "/map", label: "Карта" } : null,
    { to: "/neighbors", label: "Наши соседи" }
  ].filter((link): link is { to: string; label: string } => link !== null)

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" className="absolute inset-0 bg-black/60" aria-label="Закрыть меню" onClick={onClose} />
      <nav
        className="drawer absolute right-0 top-0 flex h-full w-[min(100%,22rem)] flex-col gap-1 overflow-auto border-l border-line/15 p-5"
        aria-label="Разделы"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="font-display text-3xl font-normal leading-none text-[#f8fbf6]">Меню</p>
          <button
            type="button"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/35 bg-white/10 text-ink backdrop-blur-xl"
            aria-label="Закрыть меню"
            onClick={onClose}
          >
            <X aria-hidden className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
        {top.map((link) => (
          <Link key={link.to} to={link.to} className={itemClass} onClick={onClose}>
            {link.label}
          </Link>
        ))}
        <div className="mt-auto flex flex-col pt-8">
          <Link to="/rules" className={itemClass} onClick={onClose}>
            Правила
          </Link>
          <Link to="/notifications" className={itemClass} onClick={onClose}>
            Уведомления
          </Link>
          <Link to="/thanks" className={itemClass} onClick={onClose}>
            Поблагодарить разработчика
          </Link>
          <p className="px-3 pt-3 text-sm text-[#f8fbf6]/85">{loading ? "Проверяем вход…" : signedIn ? email || "Вы вошли" : "Вы гость"}</p>
        </div>
      </nav>
    </div>
  )
}
