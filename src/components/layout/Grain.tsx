const noiseSvg = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`
)

export const Grain = () => (
  <div
    aria-hidden
    className="pointer-events-none fixed inset-0 z-[70] opacity-[0.28] mix-blend-multiply motion-safe:animate-grain"
    style={{
      backgroundImage: `url("data:image/svg+xml,${noiseSvg}")`,
      backgroundSize: "160px 160px"
    }}
  />
)
