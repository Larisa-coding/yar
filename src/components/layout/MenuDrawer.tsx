import { X } from "lucide-react"
import { Link } from "react-router-dom"
import { menuLinks } from "../../content/defaults"
import { useAuth } from "../../state/AuthProvider"
import { useSettings } from "../../state/SettingsProvider"

export const MenuDrawer = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { settings } = useSettings()
  const { loading, signedIn, email } = useAuth()
  if (!open) return null

  const links = menuLinks.filter((link) => {
    if (link.to === "/market" && !settings.sections.market) return false
    if (link.to === "/map" && !settings.sections.map) return false
    return true
  })

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" className="absolute inset-0 bg-black/60" aria-label="Закрыть меню" onClick={onClose} />
      <nav
        className="drawer absolute right-0 top-0 flex h-full w-[min(100%,22rem)] flex-col gap-1 overflow-auto border-l border-line/15 p-5"
        aria-label="Разделы"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="font-display text-3xl leading-none text-pine">Меню</p>
          <button
            type="button"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/35 bg-white/10 text-pine backdrop-blur-xl"
            aria-label="Закрыть меню"
            onClick={onClose}
          >
            <X aria-hidden className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
        {links.map((link) => (
          <Link key={link.to} to={link.to} className="rounded-xl px-3 py-2.5 font-display text-[1.65rem] leading-snug text-pine hover:bg-white/5" onClick={onClose}>
            {link.label}
          </Link>
        ))}
        <Link to="/meet" className="rounded-xl px-3 py-2.5 font-display text-[1.65rem] leading-snug text-pine hover:bg-white/5" onClick={onClose}>
          Познакомимся?
        </Link>
        <Link to="/rules" className="rounded-xl px-3 py-2.5 font-display text-[1.65rem] leading-snug text-pine hover:bg-white/5" onClick={onClose}>
          Правила
        </Link>
        {settings.sections.help ? (
          <Link to="/help" className="rounded-xl px-3 py-2.5 font-display text-[1.65rem] leading-snug text-pine hover:bg-white/5" onClick={onClose}>
            Где нужна помощь
          </Link>
        ) : null}
        <Link to="/favorites" className="rounded-xl px-3 py-2.5 font-display text-[1.65rem] leading-snug text-pine hover:bg-white/5" onClick={onClose}>
          Избранное
        </Link>
        <Link to="/notifications" className="rounded-xl px-3 py-2.5 font-display text-[1.65rem] leading-snug text-pine hover:bg-white/5" onClick={onClose}>
          Уведомления
        </Link>
        <div className="mt-auto pt-6">
          <Link to="/thanks" className="block rounded-xl px-3 py-2.5 font-display text-[1.65rem] leading-snug text-pine hover:bg-white/5" onClick={onClose}>
            Поблагодарить разработчика
          </Link>
          <p className="px-3 pt-3 text-sm text-muted">{loading ? "Проверяем вход…" : signedIn ? email || "Вы вошли" : "Вы гость"}</p>
        </div>
      </nav>
    </div>
  )
}
