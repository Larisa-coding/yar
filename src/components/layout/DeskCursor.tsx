import { useEffect, useState } from "react"

const fineQuery = "(hover: hover) and (pointer: fine) and (min-width: 768px)"
const motionQuery = "(prefers-reduced-motion: no-preference)"

const fieldSelector = "input, textarea, select, iframe"

export const DeskCursor = () => {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const fine = window.matchMedia(fineQuery)
    const motion = window.matchMedia(motionQuery)
    const apply = () => setEnabled(fine.matches && motion.matches)
    apply()
    fine.addEventListener("change", apply)
    motion.addEventListener("change", apply)
    return () => {
      fine.removeEventListener("change", apply)
      motion.removeEventListener("change", apply)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    const leader = document.getElementById("cursor-leader")
    const follower = document.getElementById("cursor-follower")
    if (!leader || !follower) return

    document.documentElement.classList.add("desk-cursor")
    let x = 0
    let y = 0
    let fx = 0
    let fy = 0
    let frame = 0

    const paint = () => {
      fx += (x - fx) * 0.22
      fy += (y - fy) * 0.22
      follower.style.transform = `translate(${fx}px, ${fy}px)`
      if (Math.abs(x - fx) < 0.4 && Math.abs(y - fy) < 0.4) {
        frame = 0
        return
      }
      frame = window.requestAnimationFrame(paint)
    }

    const handleMove = (event: MouseEvent) => {
      x = event.clientX
      y = event.clientY
      leader.style.transform = `translate(${x}px, ${y}px)`
      const target = event.target instanceof Element ? event.target : null
      const field = Boolean(target?.closest(fieldSelector))
      const hot = Boolean(target?.closest("a, button")) && !field
      leader.classList.toggle("is-hidden", field)
      follower.classList.toggle("is-hidden", field)
      leader.classList.toggle("is-hot", hot)
      follower.classList.toggle("is-hot", hot)
      if (!frame) frame = window.requestAnimationFrame(paint)
    }

    const handleLeave = () => {
      leader.classList.add("is-hidden")
      follower.classList.add("is-hidden")
    }

    window.addEventListener("mousemove", handleMove)
    document.documentElement.addEventListener("mouseleave", handleLeave)
    return () => {
      document.documentElement.classList.remove("desk-cursor")
      window.removeEventListener("mousemove", handleMove)
      document.documentElement.removeEventListener("mouseleave", handleLeave)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div aria-hidden>
      <div id="cursor-follower" className="cursor-anchor">
        <span className="cursor-ring" />
      </div>
      <div id="cursor-leader" className="cursor-anchor">
        <span className="cursor-dot" />
      </div>
    </div>
  )
}
