import type { ButtonHTMLAttributes } from "react"
import { cn } from "../../lib/cn"

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "quiet" | "gold" | "danger" | "ghost"
}

const tones: Record<NonNullable<ButtonProps["tone"]>, string> = {
  primary: "border border-pine bg-pine text-milk hover:border-spruce hover:bg-spruce",
  quiet: "border border-line/15 bg-white text-ink hover:bg-mist",
  gold: "border border-line/15 bg-white text-ink hover:bg-mist",
  danger: "border border-clay bg-clay text-white hover:brightness-95",
  ghost: "border border-transparent bg-transparent text-ink hover:bg-mist"
}

export const Button = ({ tone = "primary", className, type = "button", ...props }: ButtonProps) => (
  <button
    type={type}
    className={cn(
      "inline-flex min-h-14 items-center justify-center gap-2 rounded-xl px-5 py-3 text-base font-medium disabled:pointer-events-none disabled:opacity-50",
      tones[tone],
      className
    )}
    {...props}
  />
)
