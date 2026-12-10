import type { ReactNode } from "react"
import { cn } from "../../lib/cn"

const tones = {
  info: "glass border-line/15 text-ink",
  warn: "border-line/15 bg-mist text-ink",
  bad: "glass border-clay/40 text-clay",
  ok: "glass border-spruce/40 text-ink"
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
