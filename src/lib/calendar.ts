import { CalendarDay, MarketEvent } from '@/types'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isToday, getDay,
  format, addMonths, subMonths, startOfWeek as startOfWeekFn,
  addDays, isSameDay,
} from 'date-fns'
import { ja } from 'date-fns/locale'

export function buildCalendarDays(year: number, month: number, events: MarketEvent[]): CalendarDay[] {
  const date = new Date(year, month, 1)
  const monthStart = startOfMonth(date)
  const monthEnd = endOfMonth(date)

  // Monday-start week
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })

  const days = eachDayOfInterval({ start: calStart, end: calEnd })

  return days.map(day => {
    const dateStr = format(day, 'yyyy-MM-dd')
    const dow = getDay(day) // 0=Sun, 6=Sat
    return {
      date: day,
      isCurrentMonth: isSameMonth(day, date),
      isToday: isToday(day),
      isWeekend: dow === 0 || dow === 6,
      events: events.filter(e => e.date === dateStr),
    }
  })
}

export function getWeekEvents(events: MarketEvent[]): { dateStr: string; label: string; events: MarketEvent[] }[] {
  const today = new Date()
  const weekStart = startOfWeek(today, { weekStartsOn: 1 })
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  return days
    .map(day => ({
      dateStr: format(day, 'yyyy-MM-dd'),
      label: format(day, 'M月d日（E）', { locale: ja }),
      events: events
        .filter(e => e.date === format(day, 'yyyy-MM-dd'))
        .sort((a, b) => b.rank - a.rank || a.time.localeCompare(b.time)),
    }))
    .filter(d => d.events.length > 0)
}

export function formatMonthLabel(year: number, month: number): string {
  return `${year}年${month + 1}月`
}

export function navigateMonth(year: number, month: number, direction: 1 | -1): { year: number; month: number } {
  const date = new Date(year, month + direction, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}
