'use client'
import { useState, useEffect, useCallback } from 'react'
import { MarketEvent, CalendarDay, FilterCountry, FilterRank } from '@/types'
import { buildCalendarDays, formatMonthLabel, navigateMonth, getWeekEvents } from '@/lib/calendar'
import { CATEGORY_CONFIG, DAYS_OF_WEEK } from '@/lib/constants'
import { DayCell } from '@/components/calendar/DayCell'
import { DetailModal } from '@/components/modal/DetailModal'
import { CategoryDot } from '@/components/ui/CategoryBadge'
import { FlagIcon } from '@/components/ui/FlagIcon'

export default function CalendarApp() {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [events, setEvents] = useState<MarketEvent[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedDay, setSelectedDay] = useState<CalendarDay | null>(null)
  const [activeTab, setActiveTab] = useState<'home' | 'week' | 'settings'>('home')
  const [filterCountry, setFilterCountry] = useState<FilterCountry>('ALL')
  const [filterRank, setFilterRank] = useState<FilterRank>('ALL')

  const fetchEvents = useCallback(async (y: number, m: number, refresh = false) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/events?year=${y}&month=${m}${refresh ? '&refresh=1' : ''}`)
      if (res.ok) {
        const data: MarketEvent[] = await res.json()
        setEvents(data)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchEvents(year, month) }, [year, month, fetchEvents])

  const filteredEvents = events.filter(e => {
    if (filterCountry !== 'ALL' && e.country !== filterCountry) return false
    if (filterRank === '3' && e.rank < 3) return false
    if (filterRank === '2' && e.rank < 2) return false
    return true
  })

  const calendarDays = buildCalendarDays(year, month, filteredEvents)
  const weekGroups = getWeekEvents(filteredEvents)

  const handleNav = (dir: 1 | -1) => {
    const next = navigateMonth(year, month, dir)
    setYear(next.year)
    setMonth(next.month)
  }

  const handleToday = () => {
    setYear(today.getFullYear())
    setMonth(today.getMonth())
  }

  const handleAddManual = async (date: string, title: string, time: string) => {
    const res = await fetch('/api/manual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, title, time }),
    })
    if (res.ok) {
      const newEvent: MarketEvent = await res.json()
      setEvents(prev => [...prev, newEvent])
      if (selectedDay) {
        setSelectedDay(prev => prev ? {
          ...prev,
          events: [...prev.events, newEvent],
        } : null)
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex flex-col items-center">
      <div className="w-full max-w-[420px] bg-[#f0f2f5] min-h-screen flex flex-col">

        {/* Header */}
        <div className="px-5 pt-14 pb-3 bg-[#f0f2f5]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[20px] font-medium text-slate-900 tracking-tight whitespace-nowrap">
              {formatMonthLabel(year, month)}
            </span>
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Flags */}
              <div className="bg-white rounded-full px-2.5 py-1.5 flex gap-1.5 items-center border border-black/[0.07]">
                <FlagIcon country="JP" size={20} />
                <FlagIcon country="US" size={20} />
              </div>
              {/* Nav */}
              <div className="flex items-center gap-1">
                <button onClick={() => handleNav(-1)} className="w-7 h-7 rounded-full bg-white border border-black/[0.07] flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors">
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M6 2L3 5L6 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                <button onClick={handleToday} className="h-7 rounded-full bg-slate-900 text-white text-[10px] font-medium px-3 tracking-wide whitespace-nowrap">今日</button>
                <button onClick={() => handleNav(1)} className="w-7 h-7 rounded-full bg-white border border-black/[0.07] flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors">
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M4 2L7 5L4 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </div>
              {/* Refresh */}
              <button onClick={() => fetchEvents(year, month, true)} disabled={loading} className="w-[34px] h-[34px] rounded-full bg-white border border-black/[0.07] flex items-center justify-center text-slate-500 disabled:opacity-40 hover:bg-slate-50 transition-colors">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={loading ? 'animate-spin' : ''}>
                  <path d="M12 7A5 5 0 1 1 7 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M7 2L9 4L7 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>

          {/* Legend */}
          <div className="flex gap-3 mt-2">
            {(['economic', 'government', 'corporate'] as const).map(cat => (
              <div key={cat} className="flex items-center gap-1.5">
                <CategoryDot category={cat} />
                <span className="text-[10px] text-slate-400">{CATEGORY_CONFIG[cat].label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Calendar / Week / Settings */}
        {activeTab === 'home' && (
          <div className="px-2.5 pb-4">
            {/* DOW header */}
            <div className="grid mb-1" style={{ gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 0.55fr 0.55fr', gap: 3 }}>
              {DAYS_OF_WEEK.map((d, i) => (
                <div key={d} className={['text-center py-1 text-[9px] font-medium', i >= 5 ? 'text-slate-200 text-[8px]' : 'text-slate-300'].join(' ')}>
                  {d}
                </div>
              ))}
            </div>
            {/* Grid */}
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 0.55fr 0.55fr', gap: 3 }}>
              {calendarDays.map((day, i) => (
                <DayCell key={i} day={day} onClick={setSelectedDay} />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'week' && (
          <div className="flex-1 bg-white rounded-t-[24px] px-5 py-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13px] font-medium text-slate-900">今週のイベント</span>
              <div className="flex gap-1">
                {(['ALL', '3', '2'] as FilterRank[]).map(r => (
                  <button key={r} onClick={() => setFilterRank(r)}
                    className={['h-6 rounded-full px-2.5 text-[10px] font-medium transition-colors',
                      filterRank === r ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'
                    ].join(' ')}>
                    {r === 'ALL' ? 'すべて' : r === '3' ? '★★★' : '★★以上'}
                  </button>
                ))}
              </div>
            </div>
            {weekGroups.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-200">
                <p className="text-[12px]">今週のイベントはありません</p>
              </div>
            ) : (
              weekGroups.map(group => (
                <div key={group.dateStr} className="mb-3">
                  <div className="inline-flex items-center bg-slate-50 rounded-full px-2.5 py-1 text-[10px] font-medium text-slate-500 mb-2 whitespace-nowrap">
                    {group.label}
                  </div>
                  {group.events.map(event => (
                    <div key={event.id} className="flex items-center gap-2.5 py-2 border-b border-slate-50 last:border-none">
                      <div className="flex flex-col items-end min-w-[34px] gap-1 flex-shrink-0">
                        <span className="text-[9px] text-slate-300 tabular-nums whitespace-nowrap">{event.time}</span>
                        <FlagIcon country={event.country} size={16} />
                      </div>
                      <div className="w-[2.5px] self-stretch rounded-sm flex-shrink-0" style={{ background: CATEGORY_CONFIG[event.category].dot, minHeight: 32 }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[12px] font-medium text-slate-900 whitespace-nowrap overflow-hidden text-ellipsis">{event.title}</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-[9px] text-amber-400">{'★'.repeat(event.rank)}</span>
                          <span className="text-[8.5px] text-slate-300 bg-slate-50 rounded-full px-1.5 py-0.5">{CATEGORY_CONFIG[event.category].label}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="flex-1 bg-white rounded-t-[24px] px-5 py-4">
            <p className="text-[13px] font-medium text-slate-900 mb-4">設定</p>
            <div className="space-y-5">
              {/* Country filter */}
              <div>
                <p className="text-[11px] text-slate-400 mb-2">表示国</p>
                <div className="flex gap-2">
                  {([['ALL', 'すべて'], ['JP', '日本'], ['US', '米国']] as [FilterCountry, string][]).map(([val, label]) => (
                    <button key={val} onClick={() => setFilterCountry(val)}
                      className={['h-8 rounded-full px-4 text-[11px] font-medium transition-colors',
                        filterCountry === val ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'
                      ].join(' ')}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {/* Rank filter */}
              <div>
                <p className="text-[11px] text-slate-400 mb-2">重要度</p>
                <div className="flex gap-2">
                  {([['ALL', 'すべて'], ['3', '★★★のみ'], ['2', '★★以上']] as [FilterRank, string][]).map(([val, label]) => (
                    <button key={val} onClick={() => setFilterRank(val)}
                      className={['h-8 rounded-full px-4 text-[11px] font-medium transition-colors',
                        filterRank === val ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'
                      ].join(' ')}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab bar */}
        <div className="sticky bottom-0 bg-white border-t border-slate-50 flex py-2.5 pb-6">
          {([
            ['home', 'ホーム', <path d="M3 10L10 3L17 10V19H13V14H7V19H3V10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />],
            ['week', '今週', <><rect x="3" y="4" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M3 9H17M8 2V6M12 2V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></>],
            ['settings', '設定', <><circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.22 4.22l1.42 1.42M14.36 14.36l1.42 1.42M4.22 15.78l1.42-1.42M14.36 5.64l1.42-1.42" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></>],
          ] as [typeof activeTab, string, React.ReactNode][]).map(([tab, label, icon]) => (
            <button key={tab} onClick={() => setActiveTab(tab)} className="flex-1 flex flex-col items-center gap-1">
              <div className={['w-12 h-7 rounded-full flex items-center justify-center transition-colors', activeTab === tab ? 'bg-slate-900' : ''].join(' ')}>
                <svg width="18" height="18" viewBox="0 0 20 20" className={activeTab === tab ? 'text-white' : 'text-slate-200'}>
                  {icon}
                </svg>
              </div>
              <span className={['text-[9px] font-medium', activeTab === tab ? 'text-slate-900' : 'text-slate-200'].join(' ')}>{label}</span>
            </button>
          ))}
        </div>

      </div>

      {/* Modal */}
      <DetailModal day={selectedDay} onClose={() => setSelectedDay(null)} onAddManual={handleAddManual} />
    </div>
  )
}
