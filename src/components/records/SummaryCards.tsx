import { STATUS_CONFIG } from '../ui/StatusBadge'
import type { RecordStatus, StatusFilter } from '../../types/lab'

interface SummaryCardsProps {
  counts: Record<RecordStatus, number>
  onSelect: (status: StatusFilter) => void
}

export function SummaryCards({ counts, onSelect }: SummaryCardsProps) {
  return <div className="grid gap-4 sm:grid-cols-3 sm:gap-5">
    {(Object.keys(STATUS_CONFIG) as RecordStatus[]).map(status => {
      const { label, Icon } = STATUS_CONFIG[status]
      return <button key={status} className="summary-card" onClick={() => onSelect(status)} aria-label={`Lọc ${counts[status]} hồ sơ ${label.toLowerCase()}`}>
        <span className={`summary-icon status-${status}`}><Icon size={28} strokeWidth={1.8} aria-hidden="true" /></span>
        <span><span className="block text-[2.15rem] leading-none font-semibold tracking-tight">{counts[status]}</span><span className="mt-2 block text-base text-muted sm:text-lg">{label}</span></span>
      </button>
    })}
  </div>
}
