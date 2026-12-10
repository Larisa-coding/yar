import type { MouseEvent } from "react"
import { Link } from "react-router-dom"
import type { SchemePoint } from "../../lib/schemePoint"

type SchemeEvent = { id: string; title: string; point: SchemePoint }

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
  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!onPick) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    onPick({
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height
    })
  }

  return (
    <div
      className={`relative overflow-hidden rounded-[22px] border border-white/20 ${onPick ? "cursor-crosshair" : ""} ${className}`}
      onClick={handleClick}
    >
      <img src="/map/village-scheme.jpg" alt="Схема посёлка Светлый Яр" className="block h-auto w-full" />
      {events.map((event) => (
        <Link
          key={event.id}
          to={`/events/${event.id}`}
          className="absolute z-10 max-w-36 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40 bg-[#071e24]/75 px-2 py-1 text-center text-sm leading-tight text-ink backdrop-blur-md"
          style={{ left: `${event.point.x * 100}%`, top: `${event.point.y * 100}%` }}
          onClick={(click) => click.stopPropagation()}
        >
          {event.title}
        </Link>
      ))}
      {pin ? (
        <span
          className="pointer-events-none absolute z-10 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-pine"
          style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
          aria-hidden
        />
      ) : null}
    </div>
  )
}
