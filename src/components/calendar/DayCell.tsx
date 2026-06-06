'use client'
import { CalendarDay, MarketEvent } from '@/types'
import { CATEGORY_CONFIG } from '@/lib/constants'
import { FlagIcon } from '@/components/ui/FlagIcon'

interface DayCellProps {
  day: CalendarDay
  onClick: (day: CalendarDay) => void
}

function EventLine({ event }: { event: MarketEvent }) {
  const color = CATEGORY_CONFIG[event.category].color
  const dot = CATEGORY_CONFIG[event.category].dot
  return (
    <div className="flex items-center gap-[2px] mb-[2px] overflow-hidden w-full">
      <FlagIcon country={event.country} size={10} />
      <div className="w-[2px] flex-shrink-0 rounded-sm" style={{ background: dot, height: 10 }} />
      <span
        className="text-[8px] leading-tight whitespace-nowrap overflow-hidden text-ellipsis flex-1 min-w-0"
        style={{ color }}
      >
        {event.title}
      </span>
    </div>
  )
}

export function DayCell({ day, onClick }: DayCellProps) {
  const isWeekend = day.isWeekend
  const rank3 = day.events.filter(e => e.rank === 3)
  const shown = rank3.slice(0, 2)
  const extra = rank3.length - shown.length

  return (
    <div
      onClick={() => day.isCurrentMonth && onClick(day)}
      className={[
        'rounded-xl border overflow-hidden transition-colors',
        isWeekend ? 'min-h-[62px]' : 'min-h-[62px]',
        day.isCurrentMonth ? 'cursor-pointer hover:border-slate-300' : 'cursor-default',
        day.isToday
          ? 'bg-white border-[1.5px] border-slate-900'
          : day.isCurrentMonth
            ? isWeekend
              ? 'bg-[#f8f9fb] border-black/[0.04]'
              : 'bg-white border-black/[0.05]'
            : 'bg-transparent border-transparent',
      ].join(' ')}
      style={
        isWeekend
          ? { padding: '4px 2px 2px' }
          : { padding: '5px 4px 3px' }
      }
    >
      <div
        className={[
          'font-medium leading-none mb-[3px]',
          isWeekend ? 'text-[8.5px] text-slate-300' : 'text-[10px]',
          !day.isCurrentMonth
            ? 'text-slate-200'
            : day.isToday
              ? 'text-slate-900'
              : isWeekend
                ? 'text-slate-300'
                : 'text-slate-500',
        ].join(' ')}
      >
        {day.date.getDate()}
      </div>

      {day.isCurrentMonth && !isWeekend && (
        <>
          {shown.map(e => <EventLine key={e.id} event={e} />)}
          {extra > 0 && (
            <div className="text-[7px] text-slate-300 pl-1">+{extra}件</div>
          )}
        </>
      )}
    </div>
  )
}
