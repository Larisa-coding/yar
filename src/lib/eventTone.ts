export const eventTones = [
  { id: "plaster", label: "Гипс зелёный", dot: "rgba(176, 198, 176, 0.9)", line: "rgba(176, 198, 176, 0.72)", wash: "rgba(120, 148, 124, 0.22)" },
  { id: "knit", label: "Вязание синее", dot: "rgba(154, 176, 204, 0.9)", line: "rgba(154, 176, 204, 0.72)", wash: "rgba(96, 122, 156, 0.22)" },
  { id: "honey", label: "Мёд", dot: "rgba(206, 186, 140, 0.9)", line: "rgba(206, 186, 140, 0.72)", wash: "rgba(150, 128, 82, 0.22)" },
  { id: "clay", label: "Глина", dot: "rgba(196, 154, 148, 0.9)", line: "rgba(196, 154, 148, 0.72)", wash: "rgba(140, 96, 92, 0.22)" },
  { id: "moss", label: "Мох", dot: "rgba(138, 166, 146, 0.9)", line: "rgba(138, 166, 146, 0.72)", wash: "rgba(78, 112, 88, 0.24)" },
  { id: "dusk", label: "Сумерки", dot: "rgba(168, 158, 186, 0.9)", line: "rgba(168, 158, 186, 0.72)", wash: "rgba(108, 98, 132, 0.24)" }
] as const

export type EventToneId = (typeof eventTones)[number]["id"]

export const eventTone = (id: string | null | undefined) => eventTones.find((tone) => tone.id === id) ?? eventTones[0]
