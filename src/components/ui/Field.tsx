import { useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react"
import { cn } from "../../lib/cn"

export const controlClass =
  "min-h-14 w-full rounded-xl border border-line/15 bg-white px-4 py-3 text-base text-ink outline-none focus-visible:border-spruce"

type FieldProps = {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

export const Field = ({ label, hint, error, children }: FieldProps) => (
  <label className="block space-y-2">
    <span className="block text-base font-medium text-ink">{label}</span>
    {children}
    {hint ? <span className="block text-base leading-snug text-muted">{hint}</span> : null}
    {error ? (
      <span className="block text-base font-medium text-clay" role="alert">
        {error}
      </span>
    ) : null}
  </label>
)

export const TextInput = ({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) => (
  <input className={cn(controlClass, className)} {...props} />
)

export const TextArea = ({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={cn(controlClass, "min-h-32", className)} {...props} />
)

export const SelectInput = ({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={cn(controlClass, className)} {...props} />
)

export const FileField = ({
  label,
  hint,
  accept,
  onFile
}: {
  label: string
  hint?: string
  accept: string
  onFile: (file: File | null) => void
}) => {
  const [name, setName] = useState("Не выбрана")
  return (
    <Field label={label} hint={hint}>
      <span className="flex min-h-14 items-center gap-3 rounded-xl border border-line/15 bg-white px-3 py-2">
        <span className="shrink-0 rounded-lg bg-pine px-4 py-2 font-medium text-milk">Выбрать</span>
        <span className="min-w-0 break-all leading-snug">{name}</span>
        <input
          className="sr-only"
          type="file"
          accept={accept}
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null
            setName(file?.name ?? "Не выбрана")
            onFile(file)
          }}
        />
      </span>
    </Field>
  )
}
