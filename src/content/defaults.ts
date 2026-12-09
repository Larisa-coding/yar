import type { NamedOption, SiteSettings } from "../domain/models"

export const eventCategories: NamedOption[] = [
  { id: "workshop", label: "Мастер-классы" },
  { id: "kids", label: "Детские мероприятия" },
  { id: "sport", label: "Спорт и прогулки" },
  { id: "party", label: "Праздники и встречи" },
  { id: "learning", label: "Обучение" },
  { id: "art", label: "Творчество" },
  { id: "help", label: "Помощь и взаимовыручка" },
  { id: "purchase", label: "Совместные покупки" },
  { id: "other", label: "Другое" }
]

export const listingCategories: NamedOption[] = [
  { id: "buy", label: "Куплю" },
  { id: "sell", label: "Продам" },
  { id: "free", label: "Отдам даром" },
  { id: "swap", label: "Обменяю" },
  { id: "seek", label: "Ищу" },
  { id: "service", label: "Предлагаю услугу" }
]

export const neighborFilters = [
  "Творчество",
  "Обучение",
  "Ремонт",
  "Дети",
  "Спорт",
  "Домашнее хозяйство",
  "Услуги",
  "Другое"
]

export const defaultRules = [
  "Мы общаемся уважительно.",
  "Не публикуем чужие личные данные без разрешения.",
  "Не используем сайт для спама и навязчивой рекламы.",
  "Публикуем реальные мероприятия и объявления.",
  "Не оскорбляем соседей.",
  "Уважаем личные границы.",
  "Помогаем сохранять доброжелательную атмосферу."
]

export const defaultSettings: SiteSettings = {
  seasonTheme: "winter",
  musicEnabled: true,
  musicTrackUrl: null,
  heroTitle: "СВЕТЛЫЙ ЯР",
  heroSubtitle: "Наши соседи. Наши события. Наша жизнь.",
  heroPhrase: "Здесь живут свои. Давайте знакомиться!",
  welcomeTitle: "Добро пожаловать домой!",
  welcomeText:
    "Здесь можно познакомиться с соседями, найти единомышленников, поделиться своими умениями и узнать, что интересного происходит в нашем посёлке.",
  aboutText:
    "Коттеджный посёлок «Светлый Яр», Иркутская область, Голоустненский тракт, 25-й километр. Мы живём рядом. Этот сайт — чтобы знакомиться, звать друг друга на дела и не терять добрые объявления.",
  privacyText:
    "Мы храним учётную запись и то, что вы сами написали о себе. Телефон и номер дома не попадают в общий каталог. Публичная карточка появляется только после вашего согласия. Пароля у сайта нет: вход приходит письмом. Удалить карточку и связанные записи можно в профиле.",
  rules: defaultRules,
  eventCategories,
  listingCategories,
  neighborFilters,
  sections: { chat: true, market: true, map: true, help: true },
  listingTtlDays: 60,
  mapMode: "osm",
  schemaImageUrl: null,
  schemaBounds: null,
  mapAdminNote: ""
}

export const eventStatusLabel: Record<string, string> = {
  pending: "Ожидает проверки",
  published: "Опубликовано",
  rejected: "Отклонено",
  cancelled: "Отменено",
  completed: "Завершено"
}

export const listingStatusLabel: Record<string, string> = {
  pending: "Ожидает проверки",
  published: "Опубликовано",
  rejected: "Отклонено",
  closed: "Закрыто",
  expired: "Уже неактуально"
}

export const categoryLabel = (options: NamedOption[], id: string | null) =>
  options.find((item) => item.id === id)?.label ?? "Другое"

export const menuLinks = [
  { to: "/", label: "Главная" },
  { to: "/map", label: "Карта жителей" },
  { to: "/neighbors", label: "Наши соседи" },
  { to: "/events", label: "Все события" },
  { to: "/chat", label: "Болталка" },
  { to: "/market", label: "Куплю / продам" },
  { to: "/about", label: "О проекте" }
]
