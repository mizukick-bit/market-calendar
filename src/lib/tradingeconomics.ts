import { MarketEvent, Category, Country, Rank } from '@/types'

const TE_API_KEY = process.env.TE_API_KEY || 'guest:guest'
const BASE = 'https://api.tradingeconomics.com'

interface TECalendarEvent {
  CalendarId: string
  Date: string
  Country: string
  Category: string
  Event: string
  Actual: string
  Previous: string
  Forecast: string
  TEForecast: string
  Importance: number
  Currency: string
  Unit: string
}

function mapCountry(teCountry: string): Country | null {
  const c = teCountry.toLowerCase()
  if (c === 'japan') return 'JP'
  if (c === 'united states') return 'US'
  return null
}

function mapCategory(teCategory: string): Category {
  const c = teCategory.toLowerCase()
  if (c.includes('gdp') || c.includes('inflation') || c.includes('employment') ||
      c.includes('payroll') || c.includes('cpi') || c.includes('ppi') ||
      c.includes('retail') || c.includes('ism') || c.includes('pmi') ||
      c.includes('interest rate') || c.includes('trade')) return 'economic'
  if (c.includes('government') || c.includes('budget') || c.includes('bond') ||
      c.includes('boj') || c.includes('fed')) return 'government'
  return 'economic'
}

function mapRank(importance: number): Rank {
  if (importance >= 3) return 3
  if (importance === 2) return 2
  return 1
}

function toJST(utcDateStr: string): { date: string; time: string } {
  try {
    const utc = new Date(utcDateStr)
    // JST = UTC + 9h
    const jst = new Date(utc.getTime() + 9 * 60 * 60 * 1000)
    const date = jst.toISOString().slice(0, 10)
    const h = String(jst.getUTCHours()).padStart(2, '0')
    const m = String(jst.getUTCMinutes()).padStart(2, '0')
    const time = h === '00' && m === '00' ? '未定' : `${h}:${m}`
    return { date, time }
  } catch {
    return { date: utcDateStr.slice(0, 10), time: '未定' }
  }
}

export async function fetchTECalendar(year: number, month: number): Promise<MarketEvent[]> {
  const from = `${year}-${String(month + 1).padStart(2, '0')}-01`
  const lastDay = new Date(year, month + 1, 0).getDate()
  const to = `${year}-${String(month + 1).padStart(2, '0')}-${lastDay}`

  const url = `${BASE}/calendar/country/japan,united%20states/${from}/${to}?c=${TE_API_KEY}&f=json`

  const res = await fetch(url, { next: { revalidate: 3600 } })
  if (!res.ok) throw new Error(`TE API error: ${res.status}`)

  const data: TECalendarEvent[] = await res.json()

  return data
    .filter(e => e.Importance >= 2)
    .map(e => {
      const country = mapCountry(e.Country)
      if (!country) return null
      const { date, time } = toJST(e.Date)
      return {
        id: e.CalendarId,
        date,
        time,
        country,
        category: mapCategory(e.Category),
        title: e.Event,
        rank: mapRank(e.Importance),
        previous: e.Previous || null,
        forecast: e.Forecast || e.TEForecast || null,
        actual: e.Actual || null,
        ai_comment: null,
      } as MarketEvent
    })
    .filter(Boolean) as MarketEvent[]
}
