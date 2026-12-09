import type { RsvpStatus } from "../../domain/models"
import { Button } from "../ui/Button"

const options: Array<{ id: RsvpStatus; label: string }> = [
  { id: "going", label: "Я приду" },
  { id: "interested", label: "Мне интересно" },
  { id: "not_going", label: "Не смогу прийти" }
]

export const RsvpBar = ({
  value,
  pending,
  onPick
}: {
  value: RsvpStatus | null
  pending: boolean
  onPick: (value: RsvpStatus) => void
}) => (
  <div className="flex flex-wrap gap-2">
    {options.map((option) => (
      <Button
        key={option.id}
        tone={value === option.id ? "primary" : "quiet"}
        aria-pressed={value === option.id}
        disabled={pending}
        onClick={() => onPick(option.id)}
      >
        {option.label}
      </Button>
    ))}
  </div>
)
