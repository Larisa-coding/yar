const bulbs = ["bg-gold", "bg-sage", "bg-snow", "bg-[#F2D2D2]", "bg-gold", "bg-sage", "bg-snow", "bg-gold", "bg-sage", "bg-[#F2D2D2]"]

export const Garland = () => (
  <div aria-hidden className="flex justify-center gap-3 px-4 py-2">
    {bulbs.map((bulb, index) => (
      <span
        key={`${bulb}-${index}`}
        className={`h-3 w-3 rounded-full motion-reduce:animate-none animate-twinkle ${bulb}`}
        style={{ animationDelay: `${index * 0.18}s` }}
      />
    ))}
  </div>
)
