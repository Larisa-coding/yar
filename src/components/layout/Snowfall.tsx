const flakes = [
  "left-[4%] [animation-duration:14s]",
  "left-[12%] [animation-duration:18s] [animation-delay:1s]",
  "left-[20%] [animation-duration:16s] [animation-delay:2s]",
  "left-[28%] [animation-duration:20s]",
  "left-[36%] [animation-duration:15s] [animation-delay:3s]",
  "left-[44%] [animation-duration:19s] [animation-delay:1.5s]",
  "left-[52%] [animation-duration:17s]",
  "left-[60%] [animation-duration:21s] [animation-delay:2.4s]",
  "left-[68%] [animation-duration:14s] [animation-delay:0.6s]",
  "left-[76%] [animation-duration:18s] [animation-delay:1.2s]",
  "left-[84%] [animation-duration:16s]",
  "left-[92%] [animation-duration:22s] [animation-delay:2s]"
]

export const Snowfall = () => (
  <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden motion-reduce:hidden">
    {flakes.map((flake) => (
      <span key={flake} className={`absolute top-0 h-2 w-2 rounded-full bg-white/80 animate-fall motion-reduce:animate-none ${flake}`} />
    ))}
  </div>
)
