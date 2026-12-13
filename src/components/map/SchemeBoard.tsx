import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import type { SchemePoint } from "../../lib/schemePoint"

type SchemeEvent = { id: string; title: string; point: SchemePoint; color?: string }

const minScale = 1
const maxScale = 4
const dragSlop = 8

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
  const imageRef = useRef<HTMLImageElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ distance: number; scale: number } | null>(null)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })

  const clampOffset = (nextX: number, nextY: number, nextScale: number) => {
    const frame = frameRef.current
    const image = imageRef.current
    if (!frame || !image) return { x: nextX, y: nextY }
    const extraX = Math.max(0, (image.offsetWidth * nextScale - frame.clientWidth) / 2)
    const extraY = Math.max(0, (image.offsetHeight * nextScale - frame.clientHeight) / 2)
    return {
      x: Math.min(extraX, Math.max(-extraX, nextX)),
      y: Math.min(extraY, Math.max(-extraY, nextY))
    }
  }

  const applyScale = (next: number) => {
    const clamped = Math.min(maxScale, Math.max(minScale, next))
    setScale(clamped)
    setOffset((current) => clampOffset(current.x, current.y, clamped))
  }

  useEffect(() => {
    const node = frameRef.current
    if (!node) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const direction = event.deltaY < 0 ? 1 : -1
      setScale((value) => {
        const next = Math.min(maxScale, Math.max(minScale, value + direction * 0.18))
        setOffset((current) => clampOffset(current.x, current.y, next))
        return next
      })
    }
    node.addEventListener("wheel", onWheel, { passive: false })
    return () => node.removeEventListener("wheel", onWheel)
  }, [])

  const pointerDistance = () => {
    const points = [...pointers.current.values()]
    if (points.length < 2) return 0
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
  }

  const placeAt = (clientX: number, clientY: number) => {
    const image = imageRef.current
    if (!onPick || !image) return
    const rect = image.getBoundingClientRect()
    if (rect.width < 2 || rect.height < 2) return
    const x = (clientX - rect.left) / rect.width
    const y = (clientY - rect.top) / rect.height
    if (x < 0 || y < 0 || x > 1 || y > 1) return
    onPick({ x, y })
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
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
      applyScale(pinch.current.scale * (pointerDistance() / pinch.current.distance))
      return
    }
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    const dx = event.clientX - current.x
    const dy = event.clientY - current.y
    if (Math.hypot(dx, dy) <= dragSlop) return
    current.moved = true
    event.currentTarget.setPointerCapture(event.pointerId)
    setOffset(clampOffset(current.ox + dx, current.oy + dy, scale))
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size < 2) pinch.current = null
    const current = drag.current
    if (current?.id === event.pointerId) drag.current = null
    if (!current || current.id !== event.pointerId || current.moved || pinch.current) return
    if (onPick) {
      placeAt(event.clientX, event.clientY)
      return
    }
    const image = imageRef.current
    if (!onSelect || !image) return
    const rect = image.getBoundingClientRect()
    if (rect.width < 2 || rect.height < 2) return
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    let best: { id: string; distance: number } | null = null
    for (const item of events) {
      const distance = Math.hypot(item.point.x - x, item.point.y - y)
      if (!best || distance < best.distance) best = { id: item.id, distance }
    }
    if (best && best.distance <= 0.08) onSelect(best.id)
  }

  return (
    <div className={className}>
      <div
        ref={frameRef}
        className={`relative overflow-hidden rounded-[22px] border border-[rgba(214,236,230,0.28)] bg-[rgba(7,30,36,0.55)] touch-none ${onPick ? "cursor-crosshair" : "cursor-grab"}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          className="origin-center"
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
        >
          <div className="relative w-full">
            <img
              ref={imageRef}
              src="/map/village-scheme.jpg"
              alt="Схема посёлка Светлый Яр"
              className="block h-auto w-full select-none"
              draggable={false}
            />
            {events.map((event) => (
              <button
                key={event.id}
                type="button"
                data-event-id={event.id}
                tabIndex={onSelect ? 0 : -1}
                className="pointer-events-none absolute z-10 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80"
                style={{ left: `${event.point.x * 100}%`, top: `${event.point.y * 100}%`, background: event.color ?? "rgba(176, 198, 176, 0.9)" }}
                aria-label={event.title}
                onKeyDown={(key) => {
                  if (!onSelect || (key.key !== "Enter" && key.key !== " ")) return
                  key.preventDefault()
                  onSelect(event.id)
                }}
              />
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
}
