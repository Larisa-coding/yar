import { CalendarDays, House, List, Map, MessagesSquare, UserRound } from "lucide-react"
import { NavLink } from "react-router-dom"
import { useSettings } from "../../state/SettingsProvider"

const items = [
  { to: "/", label: "Главная", icon: House },
  { to: "/map", label: "Карта", icon: Map },
  { to: "/events", label: "События", icon: List },
  { to: "/chat", label: "Чат", icon: MessagesSquare },
  { to: "/profile", label: "Профиль", icon: UserRound }
]

export const MobileNav = () => {
  const { settings } = useSettings()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line/10 bg-white px-1 py-2 md:hidden" aria-label="Нижняя навигация">
      <ul className="grid grid-cols-6 gap-0.5">
        {items.map((item) => {
          const hidden = (item.to === "/map" && !settings.sections.map) || (item.to === "/chat" && !settings.sections.chat)
          if (hidden) return <li key={item.to} />
          const Icon = item.icon
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-[3.75rem] flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-center text-[11px] font-medium leading-tight tracking-tight ${isActive ? "bg-pine text-milk" : "text-ink"}`
                }
              >
                <Icon aria-hidden className="h-5 w-5" />
                {item.label}
              </NavLink>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            className="flex min-h-[3.75rem] w-full flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-center text-[11px] font-medium leading-tight tracking-tight text-ink"
            aria-label="Календарь"
            onClick={() => window.dispatchEvent(new Event("sy-calendar"))}
          >
            <CalendarDays aria-hidden className="h-5 w-5" />
            Календарь
          </button>
        </li>
      </ul>
    </nav>
  )
}
