import { useEffect, useState } from "react"

const noiseSvg = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`
)

const grainStyle = {
  backgroundImage: `url("data:image/svg+xml,${noiseSvg}")`,
  backgroundSize: "180px 180px"
}

export const Grain = ({ fixed = true }: { fixed?: boolean }) => {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const apply = () => setShown(!media.matches)
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])

  if (!shown) return null

  return (
    <div
      aria-hidden
      className={
        fixed
          ? "pointer-events-none fixed inset-0 z-[1] opacity-[0.11] mix-blend-multiply motion-safe:animate-grain"
          : "pointer-events-none absolute inset-0 opacity-[0.16] mix-blend-multiply motion-safe:animate-grain"
      }
      style={grainStyle}
    />
  )
}
