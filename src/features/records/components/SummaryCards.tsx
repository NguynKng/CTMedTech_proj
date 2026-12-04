import { STATUS_CONFIG } from '@/components/ui/StatusBadge'
import type { RecordStatus, StatusFilter } from '@/types/lab'

interface SummaryCardsProps {
  counts: Record<RecordStatus, number>
  onSelect: (status: StatusFilter) => void
}

export function SummaryCards({ counts, onSelect }: SummaryCardsProps) {
  return <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
    {(Object.keys(STATUS_CONFIG) as RecordStatus[]).map(status => {
      const { label, Icon } = STATUS_CONFIG[status]
      return <button key={status} className="summary-card" onClick={() => onSelect(status)} aria-label={`Lọc ${counts[status]} hồ sơ ${label.toLowerCase()}`}>
        <span className={`summary-icon status-${status}`}><Icon size={22} strokeWidth={1.8} aria-hidden="true" /></span>
        <span><span className="block text-[1.75rem] leading-none font-semibold tracking-tight">{counts[status]}</span><span className="mt-1.5 block text-sm text-muted">{label}</span></span>
      </button>
    })}
  </div>
}
