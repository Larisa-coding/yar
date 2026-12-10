import { useEffect, useState, type ReactNode } from "react"
import { Notice } from "../ui/Notice"
import { demoExamplesEnabled } from "../../lib/env"
import { takeYandexReturnMessage } from "../../services/yandexAuth"
import { useSeason } from "../../state/SeasonProvider"
import { CalendarDock } from "../calendar/CalendarDock"
import { DeskCursor } from "./DeskCursor"
import { Garland } from "./Garland"
import { Grain } from "./Grain"
import { Header } from "./Header"
import { MenuDrawer } from "./MenuDrawer"
import { MobileNav } from "./MobileNav"
import { Snowfall } from "./Snowfall"

export const AppShell = ({ children }: { children: ReactNode }) => {
  const { season } = useSeason()
  const [menuOpen, setMenuOpen] = useState(false)
  const [motionOk, setMotionOk] = useState(true)
  const [yandexNotice, setYandexNotice] = useState("")

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const apply = () => setMotionOk(!media.matches)
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])

  useEffect(() => {
    setYandexNotice(takeYandexReturnMessage())
  }, [])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false)
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [])

  return (
    <div className="min-h-screen bg-milk">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(195,220,169,0.28),transparent_62%)]" />
      <Grain />
      <DeskCursor />
      {season === "winter" && motionOk ? <Snowfall /> : null}
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
        К содержанию
      </a>
      <Header onMenu={() => setMenuOpen(true)} />
      {season === "winter" ? <Garland /> : null}
      {demoExamplesEnabled ? (
        <p className="bg-gold/30 px-4 py-2 text-center text-base font-bold">
          Включены учебные примеры. Это не публикации соседей, на карту и в календарь они не попадают.
        </p>
      ) : null}
      <main id="content" className="relative z-10 mx-auto w-full min-w-0 max-w-6xl overflow-x-clip px-4 pb-40 pt-6 md:pb-24 md:pt-8">
        {yandexNotice ? <div className="mb-4"><Notice>{yandexNotice}</Notice></div> : null}
        {children}
      </main>
      <MobileNav />
      <CalendarDock />
      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  )
}
