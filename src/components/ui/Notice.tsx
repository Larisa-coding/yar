import type { ReactNode } from "react"
import { cn } from "../../lib/cn"

const tones = {
  info: "bg-snow text-ink",
  warn: "bg-beige text-ink",
  bad: "bg-[#F6E6E1] text-clay",
  ok: "bg-mist text-pine"
}

export const Notice = ({
  tone = "info",
  children
}: {
  tone?: keyof typeof tones
  children: ReactNode
}) => (
  <div role="status" className={cn("rounded-[20px] border border-white/80 px-4 py-3 text-base leading-relaxed", tones[tone])}>
    {children}
  </div>
)
