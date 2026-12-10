import { CalendarDays, House, Map, MessagesSquare, UserRound } from "lucide-react"
import { NavLink } from "react-router-dom"
import { useSettings } from "../../state/SettingsProvider"

const items = [
  { to: "/", label: "Главная", icon: House },
  { to: "/map", label: "Карта", icon: Map },
  { to: "/events", label: "События", icon: CalendarDays },
  { to: "/chat", label: "Чат", icon: MessagesSquare },
  { to: "/profile", label: "Профиль", icon: UserRound }
]

export const MobileNav = () => {
  const { settings } = useSettings()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-sage/70 bg-milk px-2 py-2 md:hidden" aria-label="Нижняя навигация">
      <ul className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          const hidden = (item.to === "/map" && !settings.sections.map) || (item.to === "/chat" && !settings.sections.chat)
          if (hidden) return <li key={item.to} />
          const Icon = item.icon
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-14 flex-col items-center justify-center rounded-[2px] text-sm font-semibold tracking-tight ${isActive ? "bg-ink text-acid" : "text-ink"}`
                }
              >
                <Icon aria-hidden className="h-5 w-5" />
                {item.label}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
