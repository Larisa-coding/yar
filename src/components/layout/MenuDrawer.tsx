import { Link } from "react-router-dom"
import { menuLinks } from "../../content/defaults"
import { useAuth } from "../../state/AuthProvider"
import { useSeason } from "../../state/SeasonProvider"
import { useSettings } from "../../state/SettingsProvider"

export const MenuDrawer = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { settings } = useSettings()
  const { season, choice, setChoice } = useSeason()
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
      <button type="button" className="absolute inset-0 bg-ink/40" aria-label="Закрыть меню" onClick={onClose} />
      <nav className="glass absolute right-0 top-0 flex h-full w-[min(100%,22rem)] flex-col gap-2 overflow-auto rounded-none p-5" aria-label="Разделы">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-lg font-extrabold text-spruce">Меню</p>
          <button type="button" className="rounded-[18px] border border-line/30 bg-milk px-4 py-3 font-bold" onClick={onClose}>
            Закрыть
          </button>
        </div>
        {links.map((link) => (
          <Link key={link.to} to={link.to} className="rounded-2xl px-3 py-3 text-lg font-bold hover:bg-white" onClick={onClose}>
            {link.label}
          </Link>
        ))}
        <Link to="/meet" className="rounded-2xl px-3 py-3 text-lg hover:bg-white" onClick={onClose}>
          Познакомимся?
        </Link>
        <Link to="/rules" className="rounded-2xl px-3 py-3 text-lg hover:bg-white" onClick={onClose}>
          Правила
        </Link>
        {settings.sections.help ? (
          <Link to="/help" className="rounded-2xl px-3 py-3 text-lg hover:bg-white" onClick={onClose}>
            Нужна помощь
          </Link>
        ) : null}
        <Link to="/favorites" className="rounded-2xl px-3 py-3 text-lg hover:bg-white" onClick={onClose}>
          Избранное
        </Link>
        {profile?.role === "admin" ? (
          <Link to="/admin" className="rounded-2xl px-3 py-3 text-lg font-bold text-spruce hover:bg-white" onClick={onClose}>
            Админка
          </Link>
        ) : (
          <Link to="/admin" className="rounded-2xl px-3 py-3 text-lg text-ink/70 hover:bg-white" onClick={onClose}>
            Админка закрыта
          </Link>
        )}
        <div className="mt-4 glass p-4">
          <p className="font-bold">Новогоднее оформление</p>
          <p className="mt-1 text-ink/70">Только на этом устройстве. Для всего посёлка переключает председатель.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                ["site", "Как на сайте"],
                ["winter", "Зима"],
                ["summer", "Лето"]
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`rounded-full px-3 py-2 font-bold ${choice === value ? "bg-pine text-milk" : "bg-mist"}`}
                aria-pressed={choice === value}
                onClick={() => setChoice(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-ink/70">{season === "winter" ? "Сейчас зима." : "Сейчас лето."}</p>
        </div>
        <p className="mt-auto pt-4 text-ink/70">{loading ? "Проверяем вход…" : signedIn ? email || "Вы вошли" : "Вы гость"}</p>
      </nav>
    </div>
  )
}
