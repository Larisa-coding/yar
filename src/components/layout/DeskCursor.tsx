import { useEffect, useState } from "react"

const motionQuery = "(prefers-reduced-motion: no-preference)"
const fieldSelector = "input, textarea, select, iframe"

export const DeskCursor = () => {
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    const motion = window.matchMedia(motionQuery)
    const apply = () => setAllowed(motion.matches)
    apply()
    motion.addEventListener("change", apply)
    return () => motion.removeEventListener("change", apply)
  }, [])

  useEffect(() => {
    if (!allowed) return
    const leader = document.getElementById("cursor-leader")
    const follower = document.getElementById("cursor-follower")
    if (!leader || !follower) return

    let x = 0
    let y = 0
    let fx = 0
    let fy = 0
    let frame = 0
    let touchAt = 0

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

    const hide = () => {
      leader.classList.add("is-hidden")
      follower.classList.add("is-hidden")
      document.documentElement.classList.remove("desk-cursor")
    }

    const handlePointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        touchAt = performance.now()
        hide()
        return
      }
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return
      if (performance.now() - touchAt < 800) return

      document.documentElement.classList.add("desk-cursor")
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

    window.addEventListener("pointermove", handlePointer)
    document.documentElement.addEventListener("mouseleave", hide)
    return () => {
      hide()
      window.removeEventListener("pointermove", handlePointer)
      document.documentElement.removeEventListener("mouseleave", hide)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [allowed])

  if (!allowed) return null

  return (
    <div aria-hidden>
      <div id="cursor-follower" className="cursor-anchor is-hidden">
        <span className="cursor-ring" />
      </div>
      <div id="cursor-leader" className="cursor-anchor is-hidden">
        <span className="cursor-dot" />
      </div>
    </div>
  )
}
