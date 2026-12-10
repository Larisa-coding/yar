import { Link } from "react-router-dom"
import { menuLinks } from "../../content/defaults"
import { useAuth } from "../../state/AuthProvider"
import { useSettings } from "../../state/SettingsProvider"

export const MenuDrawer = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { settings } = useSettings()
  const { loading, signedIn, email, profile } = useAuth()
  if (!open) return null

  const links = menuLinks.filter((link) => {
    if (link.to === "/chat" && !settings.sections.chat) return false
    if (link.to === "/market" && !settings.sections.market) return false
    if (link.to === "/map" && !settings.sections.map) return false
    return true
  })

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" className="absolute inset-0 bg-ink/30" aria-label="Закрыть меню" onClick={onClose} />
      <nav
        className="absolute right-0 top-0 flex h-full w-[min(100%,22rem)] flex-col gap-1 overflow-auto border-l border-line/10 bg-white p-5"
        aria-label="Разделы"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-lg font-medium">Меню</p>
          <button type="button" className="chip bg-white" onClick={onClose}>
            Закрыть
          </button>
        </div>
        {links.map((link) => (
          <Link key={link.to} to={link.to} className="rounded-xl px-3 py-3.5 text-lg font-medium hover:bg-mist" onClick={onClose}>
            {link.label}
          </Link>
        ))}
        <Link to="/meet" className="rounded-xl px-3 py-3.5 text-lg hover:bg-mist" onClick={onClose}>
          Познакомимся?
        </Link>
        <Link to="/rules" className="rounded-xl px-3 py-3.5 text-lg hover:bg-mist" onClick={onClose}>
          Правила
        </Link>
        {settings.sections.help ? (
          <Link to="/help" className="rounded-xl px-3 py-3.5 text-lg hover:bg-mist" onClick={onClose}>
            Нужна помощь
          </Link>
        ) : null}
        <Link to="/favorites" className="rounded-xl px-3 py-3.5 text-lg hover:bg-mist" onClick={onClose}>
          Избранное
        </Link>
        {profile?.role === "admin" ? (
          <Link to="/admin" className="rounded-xl px-3 py-3.5 text-lg font-medium text-spruce hover:bg-mist" onClick={onClose}>
            Админка
          </Link>
        ) : (
          <Link to="/admin" className="rounded-xl px-3 py-3.5 text-lg text-muted hover:bg-mist" onClick={onClose}>
            Админка закрыта
          </Link>
        )}
        <p className="mt-auto pt-6 text-sm text-muted">{loading ? "Проверяем вход…" : signedIn ? email || "Вы вошли" : "Вы гость"}</p>
      </nav>
    </div>
  )
}
