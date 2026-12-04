import { Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { RecordStatus, StatusFilter } from '@/types/lab'

const filters: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả' }, { key: 'ready', label: 'Sẵn sàng' },
  { key: 'missing', label: 'Thiếu dữ liệu' }, { key: 'review', label: 'Cần kiểm tra lại' },
]

interface RecordFiltersProps {
  filter: StatusFilter
  onFilter: (filter: StatusFilter) => void
  search: string
  onSearch: (value: string) => void
  total: number
  counts: Record<RecordStatus, number>
  onPrint: () => void
}

export function RecordFilters({ filter, onFilter, search, onSearch, total, counts, onPrint }: RecordFiltersProps) {
  return <div className="record-toolbar">
    <div className="record-tabs" role="group" aria-label="Lọc trạng thái hồ sơ">
      {filters.map(({ key, label }) => <button key={key} className={`record-tab ${filter === key ? 'active' : ''}`} aria-pressed={filter === key} onClick={() => onFilter(key)}>{label}{key === 'all' ? ` (${total})` : ''}</button>)}
    </div>
    <div className="flex flex-1 flex-wrap items-center justify-end gap-3">
      <label className="search-field"><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={event => onSearch(event.target.value)} placeholder="Tìm mã khách…" aria-label="Tìm mã khách" /></label>
      <Button variant="primary" onClick={onPrint} disabled={!counts.ready} className="whitespace-nowrap">In tất cả báo cáo sẵn sàng ({counts.ready})</Button>
    </div>
  </div>
}
