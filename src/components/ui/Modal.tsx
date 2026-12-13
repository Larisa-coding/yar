import { useEffect, type ReactNode } from "react"
import { createPortal } from "react-dom"

export const Modal = ({
  title,
  open,
  onClose,
  children
}: {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
}) => {
  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 pb-24 md:pb-4">
      <button type="button" className="absolute inset-0 bg-black/60" aria-label="Закрыть окно" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title} className="plaque relative z-10 max-h-[calc(100dvh-8rem)] w-full max-w-lg overflow-auto p-5">
        <h2 className="text-2xl">{title}</h2>
        <div className="mt-4">{children}</div>
      </div>
    </div>,
    document.body
  )
}
