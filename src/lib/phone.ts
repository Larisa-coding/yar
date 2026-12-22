export const listingPhone = (value: string) => {
  const text = value.trim()
  if (!text || text.toLowerCase() === "договоримся") return ""
  return text
}

export const phoneTel = (phone: string) => {
  const trimmed = phone.trim()
  const digits = trimmed.replace(/\D/g, "")
  if (digits.length === 11 && digits.startsWith("8")) return `tel:+7${digits.slice(1)}`
  if (digits.length === 11 && digits.startsWith("7")) return `tel:+${digits}`
  if (trimmed.startsWith("+")) return `tel:+${digits}`
  return `tel:${digits}`
}
