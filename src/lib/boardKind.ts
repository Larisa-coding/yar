export const boardKinds = [
  { id: "sell", title: "Куплю-продам", text: "Вещи: продам, отдам, обменяю." },
  { id: "service", title: "Услуги", text: "Что сосед умеет и готов сделать." },
  { id: "request", title: "Запрос услуги", text: "Где нужна помощь." }
] as const

export type BoardKind = (typeof boardKinds)[number]["id"]

export const boardKindOf = (category: string): BoardKind =>
  category === "service" || category === "request" ? category : "sell"
