import { useEffect, useState } from "react"

const flakes = [
  { left: "6%", delay: "-8s", duration: "28s", size: 5, opacity: 0.32, drift: "14px" },
  { left: "18%", delay: "-20s", duration: "34s", size: 3, opacity: 0.22, drift: "-18px" },
  { left: "31%", delay: "4s", duration: "26s", size: 6, opacity: 0.28, drift: "10px" },
  { left: "44%", delay: "-14s", duration: "32s", size: 3, opacity: 0.2, drift: "-12px" },
  { left: "57%", delay: "-4s", duration: "30s", size: 4, opacity: 0.26, drift: "16px" },
  { left: "69%", delay: "9s", duration: "36s", size: 3, opacity: 0.18, drift: "-8px" },
  { left: "81%", delay: "-24s", duration: "27s", size: 5, opacity: 0.3, drift: "12px" },
  { left: "92%", delay: "-2s", duration: "33s", size: 3, opacity: 0.2, drift: "-20px" },
  { left: "12%", delay: "16s", duration: "31s", size: 4, opacity: 0.22, drift: "8px" },
  { left: "74%", delay: "-11s", duration: "29s", size: 4, opacity: 0.24, drift: "-14px" }
]

const motionQuery = "(prefers-reduced-motion: no-preference)"

export const Snow = () => {
  const [play, setPlay] = useState(() => typeof window !== "undefined" && window.matchMedia(motionQuery).matches)

  useEffect(() => {
    const media = window.matchMedia(motionQuery)
    const apply = () => setPlay(media.matches)
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])

  if (!play) return null

  return (
    <div className="snow" aria-hidden>
      {flakes.map((flake) => (
        <span
          key={flake.left + flake.delay}
          style={{
            left: flake.left,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            ["--drift" as string]: flake.drift
          }}
        />
      ))}
    </div>
  )
}
