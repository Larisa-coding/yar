import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { createPortal } from "react-dom"
import type { SchemePoint } from "../../lib/schemePoint"

type SchemeEvent = { id: string; title: string; point: SchemePoint; color?: string }

export const SchemeBoard = ({
  events = [],
  pin = null,
  onPick,
  onSelect,
  className = ""
}: {
  events?: SchemeEvent[]
  pin?: SchemePoint | null
  onPick?: (point: SchemePoint) => void
  onSelect?: (id: string) => void
  className?: string
}) => {
  const frameRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ distance: number; scale: number } | null>(null)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [full, setFull] = useState(false)

  useEffect(() => {
    const node = frameRef.current
    if (!node) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      setScale((value) => Math.min(4, Math.max(1, value + (event.deltaY < 0 ? 0.18 : -0.18))))
    }
    node.addEventListener("wheel", onWheel, { passive: false })
    return () => node.removeEventListener("wheel", onWheel)
  }, [full])

  useEffect(() => {
    if (!full) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFull(false)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [full])

  const pointerDistance = () => {
    const points = [...pointers.current.values()]
    if (points.length < 2) return 0
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    event.currentTarget.setPointerCapture(event.pointerId)
    if (pointers.current.size >= 2) {
      pinch.current = { distance: pointerDistance(), scale }
      drag.current = null
      return
    }
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y, moved: false }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.current.size >= 2 && pinch.current && pinch.current.distance > 0) {
      const next = pinch.current.scale * (pointerDistance() / pinch.current.distance)
      setScale(Math.min(4, Math.max(1, next)))
      return
    }
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    const dx = event.clientX - current.x
    const dy = event.clientY - current.y
    if (Math.hypot(dx, dy) > 4) current.moved = true
    setOffset({ x: current.ox + dx, y: current.oy + dy })
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size < 2) pinch.current = null
    const current = drag.current
    drag.current = null
    if (pointers.current.size > 0 || !current || current.moved || !onPick || !innerRef.current) return
    const rect = innerRef.current.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    onPick({
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height
    })
  }

  const board = (
    <div className={full ? "flex h-full min-h-0 flex-col" : className}>
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          className="glass rounded-full border border-white/25 px-4 py-2 text-sm text-ink"
          onClick={() => setFull((value) => !value)}
        >
          {full ? "Закрыть" : "На весь вид"}
        </button>
      </div>
      <div
        ref={frameRef}
        className={`relative overflow-hidden rounded-[22px] border border-white/20 ${full ? "min-h-0 flex-1" : ""} ${onPick ? "cursor-grab" : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div
          ref={innerRef}
          className={full ? "flex h-full items-center justify-center" : ""}
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: "center center" }}
        >
          <div className="relative w-full">
            <img
              src="/map/village-scheme.jpg"
              alt="Схема посёлка Светлый Яр"
              className="block h-auto max-h-[calc(100svh-6rem)] w-full object-contain"
              draggable={false}
            />
            {events.map((event) => (
              <button
                key={event.id}
                type="button"
                className="absolute z-10 h-7 w-7 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${event.point.x * 100}%`, top: `${event.point.y * 100}%` }}
                aria-label={event.title}
                onClick={(click) => {
                  click.stopPropagation()
                  onSelect?.(event.id)
                }}
              >
                <span
                  className="pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80"
                  style={{ background: event.color ?? "rgba(176, 198, 176, 0.9)" }}
                />
              </button>
            ))}
            {pin ? (
              <span
                className="pointer-events-none absolute z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-white/70"
                style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
                aria-hidden
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )

  if (!full) return board
  return createPortal(<div className="fixed inset-0 z-[80] bg-[#071e24] p-4">{board}</div>, document.body)
}
