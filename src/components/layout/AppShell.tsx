import { useEffect, useState, type ReactNode } from "react"
import { lightHaptic } from "../../lib/haptic"
import { Notice } from "../ui/Notice"
import { demoExamplesEnabled } from "../../lib/env"
import { takeYandexReturnMessage } from "../../services/yandexAuth"
import { useAuth } from "../../state/AuthProvider"
import { CalendarDock } from "../calendar/CalendarDock"
import { DeskCursor } from "./DeskCursor"
import { Snow } from "./Snow"
import { Header } from "./Header"
import { MenuDrawer } from "./MenuDrawer"
import { MobileNav } from "./MobileNav"

export const AppShell = ({ children }: { children: ReactNode }) => {
  const { authError } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [yandexNotice, setYandexNotice] = useState("")

  useEffect(() => {
    setYandexNotice(takeYandexReturnMessage())
  }, [])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false)
    }
    const handleTap = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) return
      const target = event.target
      if (!(target instanceof Element)) return
      const control = target.closest("button, [data-haptic], a.sage-pill, .mobile-nav a")
      if (!control) return
      if (control instanceof HTMLButtonElement && control.disabled) return
      lightHaptic()
    }
    window.addEventListener("keydown", handleKey)
    window.addEventListener("pointerdown", handleTap)
    return () => {
      window.removeEventListener("keydown", handleKey)
      window.removeEventListener("pointerdown", handleTap)
    }
  }, [])

  return (
    <div className="app-shell min-h-screen bg-milk">
      <Snow />
      <DeskCursor />
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:glass focus:px-4 focus:py-2"
      >
        К содержанию
      </a>
      <Header onMenu={() => setMenuOpen(true)} />
      {demoExamplesEnabled ? (
        <p className="glass border-b border-line/10 px-4 py-2 text-center text-base">
          Включены учебные примеры. Это не публикации соседей, на карту и в календарь они не попадают.
        </p>
      ) : null}
      <main id="content" className="relative z-10 mx-auto w-full min-w-0 max-w-6xl overflow-x-clip px-5 pb-6 pt-8 md:px-10 md:pb-28 md:pt-10">
        {yandexNotice ? (
          <div className="mb-4">
            <Notice>{yandexNotice}</Notice>
          </div>
        ) : null}
        {authError ? (
          <div className="mb-4">
            <Notice tone="bad">{authError}</Notice>
          </div>
        ) : null}
        {children}
      </main>
      <MobileNav />
      <CalendarDock />
      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  )
}
