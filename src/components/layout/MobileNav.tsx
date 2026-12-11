import { CalendarDays, House, List, Map, UserRound } from "lucide-react"
import { NavLink } from "react-router-dom"
import { useSettings } from "../../state/SettingsProvider"

const items = [
  { to: "/", label: "Главная", icon: House },
  { to: "/map", label: "Карта", icon: Map },
  { to: "/events", label: "События", icon: List },
  { to: "/profile", label: "Профиль", icon: UserRound }
]

export const MobileNav = () => {
  const { settings } = useSettings()
  return (
    <nav className="mobile-nav glass fixed inset-x-0 bottom-0 z-20 border-t border-line/10 px-2 py-2 md:hidden" aria-label="Нижняя навигация">
      <ul className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          if (item.to === "/map" && !settings.sections.map) return <li key={item.to} />
          const Icon = item.icon
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-[3.75rem] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-center text-[13px] font-medium leading-tight ${isActive ? "bg-pine text-milk" : "text-ink"}`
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
            className="flex min-h-[3.75rem] w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-center text-[13px] font-medium leading-tight text-ink"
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
