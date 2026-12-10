import type { ReactNode } from "react"
import { cn } from "../../lib/cn"

const tones = {
  info: "border-line/15 bg-white text-ink",
  warn: "border-line/15 bg-mist text-ink",
  bad: "border-clay/30 bg-white text-clay",
  ok: "border-spruce/30 bg-white text-ink"
}

export const Notice = ({
  tone = "info",
  children
}: {
  tone?: keyof typeof tones
  children: ReactNode
}) => (
  <div role="status" className={cn("rounded-xl border px-4 py-3 text-base leading-relaxed", tones[tone])}>
    {children}
  </div>
)
