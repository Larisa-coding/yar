import type { ReactNode } from "react"

export const EmptyState = ({ title, text, action }: { title: string; text: string; action?: ReactNode }) => (
  <div className="mx-auto w-full max-w-xl border border-line/30 bg-white/80 px-5 py-8 text-center">
    <h2 className="text-2xl text-ink">{title}</h2>
    <p className="mx-auto mt-3 max-w-xl font-editorial text-lg leading-relaxed">{text}</p>
    {action ? <div className="mt-5">{action}</div> : null}
  </div>
)
