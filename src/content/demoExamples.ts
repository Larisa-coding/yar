export type DemoExample = {
  id: string
  title: string
  when: string
  place: string
  summary: string
  people: string
}

export const demoExamples: DemoExample[] = [
  {
    id: "demo-plaster",
    title: "Мастер-класс по гипсу",
    when: "Дата уточняется",
    place: "Улица Успешная",
    summary: "Учебная карточка. Это не встреча соседей, и такой улицы на карте нет.",
    people: "5 соседей в примере"
  },
  {
    id: "demo-new-year",
    title: "Новогодняя встреча жителей",
    when: "27 декабря",
    place: "Территория посёлка",
    summary: "Учебная карточка для праздничного оформления. В календарь она не попадает.",
    people: "Пример"
  },
  {
    id: "demo-walk",
    title: "Совместная прогулка по лесу",
    when: "Дата уточняется",
    place: "Лес рядом с посёлком",
    summary: "Учебная карточка. Точку на карте для неё не ставим.",
    people: "Пример"
  }
]
