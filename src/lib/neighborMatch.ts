import type { PublicNeighbor } from "../domain/models"

const stems: Record<string, string[]> = {
  Творчество: ["твор", "мастер", "класс", "рисов", "музык", "рукодел", "лепк", "фото", "танц", "хор", "вяз", "шить", "керам", "театр", "хобби"],
  Обучение: ["обуч", "урок", "репет", "учит", "курс", "язык", "школ", "лекц", "знан", "англ", "матем", "настав", "тьютор", "занят"],
  Ремонт: ["ремонт", "строй", "электр", "сантех", "плотн"],
  Дети: ["дет", "ребен", "ребён", "нян"],
  Спорт: ["спорт", "прогул", "йог", "футбол", "лыж", "бег"],
  "Домашнее хозяйство": ["хозяй", "сад", "огород", "уборк", "готов"],
  Услуги: ["услуг", "помог", "сделаю", "возьму"]
}

export const neighborText = (person: PublicNeighbor) =>
  [
    person.searchText,
    person.displayName,
    person.occupation,
    person.about,
    person.services,
    person.skills.join(" "),
    person.interests.join(" "),
    person.freeTime,
    person.howHelpful,
    person.contactMethods
  ]
    .join(" ")
    .toLowerCase()

export const matchesNeighborFilter = (person: PublicNeighbor, filter: string) => {
  const haystack = neighborText(person)
  if (filter === "Другое") {
    return !Object.values(stems).some((list) => list.some((stem) => haystack.includes(stem)))
  }
  return (stems[filter] ?? [filter.toLowerCase()]).some((stem) => haystack.includes(stem))
}
