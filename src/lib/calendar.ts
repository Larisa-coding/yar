export type CalendarCell = { date: string; inMonth: boolean }

export const buildMonthGrid = (year: number, month: number): CalendarCell[] => {
  const firstWeekday = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells: CalendarCell[] = []

  for (let index = 0; index < firstWeekday; index += 1) {
    const date = new Date(Date.UTC(year, month - 1, 1 - (firstWeekday - index)))
    cells.push({ date: date.toISOString().slice(0, 10), inMonth: false })
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(Date.UTC(year, month - 1, day))
    cells.push({ date: date.toISOString().slice(0, 10), inMonth: true })
  }
  while (cells.length % 7 !== 0) {
    const [yearPart, monthPart, dayPart] = cells[cells.length - 1].date.split("-").map(Number)
    const date = new Date(Date.UTC(yearPart, monthPart - 1, dayPart + 1))
    cells.push({ date: date.toISOString().slice(0, 10), inMonth: false })
  }
  return cells
}

export const weekdayLabels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
