import { STATUS_CONFIG } from '@/components/ui/StatusBadge'
import type { RecordStatus, StatusFilter } from '@/types/lab'
import { AnimatedNumber } from '@/components/ui/AnimatedNumber'
import { formatCount } from '@/lib/format'

interface SummaryCardsProps {
  counts: Record<RecordStatus, number>
  onSelect: (status: StatusFilter) => void
  filter: StatusFilter
  approvedCount: number
}

export function SummaryCards({ counts, onSelect, filter, approvedCount }: SummaryCardsProps) {
  return <div className="summary-grid grid grid-cols-3 gap-3 sm:gap-4">
    {(Object.keys(STATUS_CONFIG) as RecordStatus[]).map(status => {
      const { label, Icon } = STATUS_CONFIG[status]
      return <button key={status} className="summary-card" aria-pressed={filter === status} onClick={() => onSelect(filter === status ? 'all' : status)} aria-label={`Lọc ${formatCount(counts[status])} hồ sơ ${label.toLowerCase()}`}>
        <span className={`summary-icon status-${status}`}><Icon size={22} strokeWidth={1.8} aria-hidden="true" /></span>
        <span><span className="block text-[1.75rem] leading-none font-semibold tracking-tight tabular-nums"><AnimatedNumber value={counts[status]} /></span><span className="summary-label mt-1.5 block text-sm text-muted">{label}</span>{status === 'ready' && <span className="summary-approval">{formatCount(approvedCount)}/{formatCount(counts.ready)} đã duyệt</span>}</span>
      </button>
    })}
  </div>
}
