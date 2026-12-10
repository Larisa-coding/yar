import { useEffect, useState, type MouseEvent } from "react"
import { Link } from "react-router-dom"
import type { SchemePoint } from "../../lib/schemePoint"

type SchemeEvent = { id: string; title: string; point: SchemePoint; when?: string }

export const SchemeBoard = ({
  events = [],
  pin = null,
  onPick,
  className = ""
}: {
  events?: SchemeEvent[]
  pin?: SchemePoint | null
  onPick?: (point: SchemePoint) => void
  className?: string
}) => {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = events.find((event) => event.id === openId) ?? null

  useEffect(() => {
    if (!openId) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenId(null)
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [openId])

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!onPick) {
      setOpenId(null)
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    onPick({
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height
    })
  }

  return (
    <div className={className}>
      <div
        className={`relative overflow-hidden rounded-[22px] border border-white/20 ${onPick ? "cursor-crosshair" : ""}`}
        onClick={handleClick}
      >
        <img src="/map/village-scheme.jpg" alt="Схема посёлка Светлый Яр" className="block h-auto w-full" />
        {events.map((event) => (
          <button
            key={event.id}
            type="button"
            className="absolute z-10 h-11 w-11 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${event.point.x * 100}%`, top: `${event.point.y * 100}%` }}
            aria-label={event.title}
            aria-expanded={openId === event.id}
            onClick={(click) => {
              click.stopPropagation()
              setOpenId((current) => (current === event.id ? null : event.id))
            }}
          >
            <span className="pointer-events-none absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-pine shadow-[0_0_0_1px_rgba(7,30,36,0.4)]" />
          </button>
        ))}
        {pin ? (
          <span
            className="pointer-events-none absolute z-10 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-pine"
            style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
            aria-hidden
          />
        ) : null}
      </div>
      {open ? (
        <div className="plaque mt-3 w-full max-w-[18rem] p-3 text-sm leading-snug">
          <p className="text-xs uppercase tracking-[0.14em] text-spruce">Событие</p>
          <p className="mt-1 break-words text-base font-medium">{open.title}</p>
          {open.when ? <p className="mt-1 text-spruce">{open.when}</p> : null}
          <Link to={`/events/${open.id}`} className="mt-2 inline-block font-medium text-spruce">
            Открыть
          </Link>
        </div>
      ) : null}
    </div>
  )
}
