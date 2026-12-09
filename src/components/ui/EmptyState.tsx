import type { ReactNode } from "react"

export const EmptyState = ({ title, text, action }: { title: string; text: string; action?: ReactNode }) => (
  <div className="rounded-3xl border border-dashed border-sage bg-white px-5 py-8 text-center shadow-soft max-md:mr-16">
    <h2 className="text-2xl font-extrabold text-spruce">{title}</h2>
    <p className="mx-auto mt-3 max-w-xl text-lg leading-relaxed">{text}</p>
    {action ? <div className="mt-5">{action}</div> : null}
  </div>
)
