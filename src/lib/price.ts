export const readPrice = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null
  const text = String(value).trim().replace(/\s/g, "").replace(",", ".")
  if (!text) return null
  const number = Number(text)
  return Number.isFinite(number) ? number : null
}

export const formatRubles = (price: number | null | undefined) => {
  if (price === null || price === undefined || !Number.isFinite(price)) return ""
  const text = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(price)
  return `${text} ₽`
}
