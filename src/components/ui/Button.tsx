import type { ButtonHTMLAttributes } from "react"
import { cn } from "../../lib/cn"

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "quiet" | "gold" | "danger" | "ghost"
}

const tones: Record<NonNullable<ButtonProps["tone"]>, string> = {
  primary: "bg-spruce text-white hover:bg-pine",
  quiet: "border border-sage/80 bg-white text-ink hover:bg-mist",
  gold: "bg-gold text-ink hover:brightness-95",
  danger: "bg-clay text-white hover:brightness-95",
  ghost: "bg-transparent text-spruce hover:bg-mist"
}

export const Button = ({ tone = "primary", className, type = "button", ...props }: ButtonProps) => (
  <button
    type={type}
    className={cn(
      "inline-flex min-h-12 items-center justify-center gap-2 rounded-[2px] px-5 py-3 text-base font-semibold tracking-tight transition duration-200 disabled:pointer-events-none disabled:opacity-50",
      tones[tone],
      className
    )}
    {...props}
  />
)
