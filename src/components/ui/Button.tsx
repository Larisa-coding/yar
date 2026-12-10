import type { ButtonHTMLAttributes } from "react"
import { cn } from "../../lib/cn"

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "quiet" | "gold" | "danger" | "ghost"
}

const tones: Record<NonNullable<ButtonProps["tone"]>, string> = {
  primary: "bg-pine text-milk hover:-translate-y-0.5 hover:bg-spruce",
  quiet: "border border-line/30 bg-milk text-ink hover:-translate-y-0.5 hover:bg-white",
  gold: "bg-gold text-ink hover:brightness-95",
  danger: "bg-clay text-white hover:brightness-95",
  ghost: "bg-transparent text-spruce hover:bg-mist"
}

export const Button = ({ tone = "primary", className, type = "button", ...props }: ButtonProps) => (
  <button
    type={type}
    className={cn(
      "inline-flex min-h-12 items-center justify-center gap-2 rounded-[18px] px-5 py-3 text-base font-bold disabled:pointer-events-none disabled:opacity-50",
      tones[tone],
      className
    )}
    {...props}
  />
)
