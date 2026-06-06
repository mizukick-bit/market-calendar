import { Category } from '@/types'
import { CATEGORY_CONFIG } from '@/lib/constants'

export function CategoryBadge({ category }: { category: Category }) {
  const cfg = CATEGORY_CONFIG[category]
  return (
    <span
      style={{ background: cfg.bg, color: cfg.color }}
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-medium whitespace-nowrap flex-shrink-0"
    >
      {cfg.label}
    </span>
  )
}

export function RankStars({ rank }: { rank: 1 | 2 | 3 }) {
  return (
    <span className="text-amber-400 text-[9px] tracking-widest whitespace-nowrap flex-shrink-0">
      {'★'.repeat(rank)}{'☆'.repeat(3 - rank)}
    </span>
  )
}

export function CategoryDot({ category }: { category: Category }) {
  const cfg = CATEGORY_CONFIG[category]
  return (
    <span
      className="inline-block w-[7px] h-[7px] rounded-full flex-shrink-0"
      style={{ background: cfg.dot }}
    />
  )
}
