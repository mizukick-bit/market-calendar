'use client'
import { useEffect, useRef, useState } from 'react'
import { CalendarDay, MarketEvent } from '@/types'
import { CategoryBadge, RankStars } from '@/components/ui/CategoryBadge'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { CATEGORY_CONFIG } from '@/lib/constants'
import { format } from 'date-fns'
import { ja } from 'date-fns/locale'

interface ModalProps {
  day: CalendarDay | null
  onClose: () => void
  onAddManual: (date: string, title: string, time: string) => Promise<void>
}

function AIComment({ eventId, title, previous, forecast, actual, country, category }: {
  eventId: string; title: string; previous: string | null
  forecast: string | null; actual: string | null
  country: string; category: string
}) {
  const [comment, setComment] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    fetch('/api/comment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, title, previous, forecast, actual, country, category }),
    })
      .then(r => r.json())
      .then(d => setComment(d.comment))
      .catch(() => setComment(null))
      .finally(() => setLoading(false))
  }, [eventId])

  if (loading) return (
    <div className="mt-2 bg-slate-50 rounded-lg p-2 flex items-center gap-1.5">
      <div className="w-3.5 h-3.5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
        <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
      </div>
      <span className="text-[10px] text-slate-300">解析中...</span>
    </div>
  )

  if (!comment) return null
  return (
    <div className="mt-2 bg-slate-50 rounded-lg p-2 flex items-start gap-1.5">
      <div className="w-3.5 h-3.5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-px">
        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
          <path d="M4 1L4.9 3.1L7 3.3L5.5 4.8L5.9 7L4 5.9L2.1 7L2.5 4.8L1 3.3L3.1 3.1L4 1Z" fill="#3b82f6" />
        </svg>
      </div>
      <p className="text-[10px] text-slate-500 leading-relaxed">{comment}</p>
    </div>
  )
}

function EventCard({ event }: { event: MarketEvent }) {
  const accentColor = CATEGORY_CONFIG[event.category].dot
  return (
    <div className="px-5 py-3.5 border-b border-slate-50 last:border-none">
      <div className="flex items-start gap-2.5">
        <div className="w-[3px] self-stretch rounded-sm flex-shrink-0 mt-0.5" style={{ background: accentColor, minHeight: 40 }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
            <CategoryBadge category={event.category} />
            <RankStars rank={event.rank} />
            <div className="ml-auto flex items-center gap-1 flex-shrink-0">
              <span className="text-[10px] text-slate-300 tabular-nums whitespace-nowrap">{event.time}</span>
              <FlagIcon country={event.country} size={16} />
            </div>
          </div>
          <div className="text-[13px] font-medium text-slate-900 leading-snug mb-2 whitespace-nowrap overflow-hidden text-ellipsis">
            {event.title}
          </div>
          <div className="flex gap-1.5 mb-0">
            {(['previous', 'forecast', 'actual'] as const).map(key => {
              const labels = { previous: '前回', forecast: '予想', actual: '結果' }
              const val = event[key]
              return (
                <div key={key} className="bg-slate-50 rounded-lg px-2 py-1.5 flex-1">
                  <div className="text-[8.5px] text-slate-300 mb-0.5 whitespace-nowrap">{labels[key]}</div>
                  <div className={[
                    'text-[11px] font-medium whitespace-nowrap',
                    key === 'actual' && val ? 'text-emerald-500' : val ? 'text-slate-600' : 'text-slate-200',
                  ].join(' ')}>
                    {val || '—'}
                  </div>
                </div>
              )
            })}
          </div>
          <AIComment
            eventId={event.id}
            title={event.title}
            previous={event.previous}
            forecast={event.forecast}
            actual={event.actual}
            country={event.country}
            category={event.category}
          />
        </div>
      </div>
    </div>
  )
}

export function DetailModal({ day, onClose, onAddManual }: ModalProps) {
  const [inputTitle, setInputTitle] = useState('')
  const [inputTime, setInputTime] = useState('')
  const [adding, setAdding] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (day) { setInputTitle(''); setInputTime('') }
  }, [day])

  if (!day) return null

  const allEvents = [...day.events].sort((a, b) => b.rank - a.rank || a.time.localeCompare(b.time))
  const dateLabel = format(day.date, 'yyyy年M月d日（E）', { locale: ja })

  const handleAdd = async () => {
    if (!inputTitle.trim()) return
    setAdding(true)
    await onAddManual(
      format(day.date, 'yyyy-MM-dd'),
      inputTitle.trim(),
      inputTime || '未定'
    )
    setInputTitle('')
    setInputTime('')
    setAdding(false)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: 'rgba(10,15,30,0.35)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white w-full max-w-[400px] rounded-t-[24px] max-h-[85vh] flex flex-col">
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-0">
          <div className="w-9 h-1 rounded-full bg-slate-200" />
        </div>

        {/* Header */}
        <div className="px-5 py-3 border-b border-slate-50">
          <div className="text-[11px] font-medium text-slate-300 tracking-wider uppercase mb-1">{dateLabel}</div>
          <div className="flex items-center justify-between">
            <div className="text-[15px] font-medium text-slate-900 tracking-tight">
              {allEvents.length}件のイベント
            </div>
            <button onClick={onClose} className="text-slate-300 hover:text-slate-500 transition-colors">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Events list */}
        <div className="flex-1 overflow-y-auto">
          {allEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-200">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="mb-3">
                <rect x="4" y="6" width="24" height="22" rx="3" stroke="currentColor" strokeWidth="1.5" />
                <path d="M4 12H28" stroke="currentColor" strokeWidth="1.5" />
                <path d="M10 3V9M22 3V9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <p className="text-[12px]">イベントなし</p>
            </div>
          ) : (
            allEvents.map(e => <EventCard key={e.id} event={e} />)
          )}
        </div>

        {/* Add manual event */}
        <div className="px-5 py-3 border-t border-slate-50 flex items-center gap-2">
          <input
            type="time"
            value={inputTime}
            onChange={e => setInputTime(e.target.value)}
            className="w-[72px] h-9 rounded-xl border border-slate-100 bg-slate-50 text-[11px] text-slate-600 px-2 outline-none focus:border-slate-300"
          />
          <input
            ref={inputRef}
            type="text"
            placeholder="メモを追加..."
            value={inputTitle}
            onChange={e => setInputTitle(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            className="flex-1 h-9 rounded-xl border border-slate-100 bg-slate-50 text-[12px] text-slate-700 px-3 outline-none focus:border-slate-300 placeholder:text-slate-200"
          />
          <button
            onClick={handleAdd}
            disabled={!inputTitle.trim() || adding}
            className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center flex-shrink-0 disabled:opacity-30 transition-opacity"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 2V12M2 7H12" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
