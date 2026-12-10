import { useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react"
import { cn } from "../../lib/cn"

export const controlClass =
  "min-h-12 w-full rounded-[18px] border border-line/30 bg-milk px-4 py-3 text-base text-ink outline-none focus-visible:border-spruce"

type FieldProps = {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

export const Field = ({ label, hint, error, children }: FieldProps) => (
  <label className="block space-y-2">
    <span className="block text-base font-bold text-ink">{label}</span>
    {children}
    {hint ? <span className="block text-base text-ink/70">{hint}</span> : null}
    {error ? (
      <span className="block text-base font-semibold text-clay" role="alert">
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
  const [name, setName] = useState("Файл не выбран")
  return (
    <Field label={label} hint={hint}>
      <span className="flex min-h-12 items-center gap-3 rounded-[18px] border border-line/30 bg-milk px-3 py-2">
        <span className="rounded-full bg-pine px-4 py-2 font-bold text-milk">Выбрать файл</span>
        <span className="truncate">{name}</span>
        <input
          className="sr-only"
          type="file"
          accept={accept}
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null
            setName(file?.name ?? "Файл не выбран")
            onFile(file)
          }}
        />
      </span>
    </Field>
  )
}
