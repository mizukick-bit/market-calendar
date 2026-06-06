export type Country = 'JP' | 'US'
export type Category = 'economic' | 'government' | 'corporate' | 'manual'
export type Rank = 1 | 2 | 3

export interface MarketEvent {
  id: string
  date: string           // YYYY-MM-DD
  time: string           // HH:MM JST or "未定"
  country: Country
  category: Category
  title: string
  rank: Rank
  previous: string | null
  forecast: string | null
  actual: string | null
  ai_comment: string | null
}

export interface CalendarDay {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isWeekend: boolean
  events: MarketEvent[]
}

export type FilterCountry = 'ALL' | 'JP' | 'US'
export type FilterRank = 'ALL' | '3' | '2'
export type FilterCategory = 'ALL' | 'economic' | 'government' | 'corporate'
