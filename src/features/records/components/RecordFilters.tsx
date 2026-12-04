import { Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { RecordStatus, StatusFilter } from '@/types/lab'
import { useEffect, useRef } from 'react'
import { formatCount } from '@/lib/format'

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
  selectionCount: number
  onClearSelection: () => void
  onPrintSelection: () => void
}

export function RecordFilters({ filter, onFilter, search, onSearch, total, counts, onPrint, selectionCount, onClearSelection, onPrintSelection }: RecordFiltersProps) {
  const tabs = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.matchMedia('(max-width: 640px)').matches) {
      const active = tabs.current?.querySelector<HTMLElement>('.active')
      if (active && tabs.current) tabs.current.scrollTo({ left: active.offsetLeft - tabs.current.offsetLeft - 8 })
    }
  }, [filter])
  return <div className="record-toolbar">
    <div ref={tabs} className="record-tabs" role="group" aria-label="Lọc trạng thái hồ sơ">
      {filters.map(({ key, label }) => <button key={key} className={`record-tab ${filter === key ? 'active' : ''}`} aria-label={key === 'all' ? `${label} (${formatCount(total)})` : label} aria-pressed={filter === key} onClick={() => onFilter(key)}>{label}<span aria-hidden="true"> ({formatCount(key === 'all' ? total : counts[key])})</span></button>)}
    </div>
    <div className="flex flex-1 flex-wrap items-center justify-end gap-3">
      <label className="search-field"><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={event => onSearch(event.target.value)} placeholder="Tìm mã khách…" aria-label="Tìm mã khách" /></label>
      <div className="print-toolbar">{selectionCount ? <><span>Đã chọn {formatCount(selectionCount)} hồ sơ</span><Button onClick={onClearSelection}>Bỏ chọn</Button><Button variant="primary" onClick={onPrintSelection}>In {formatCount(selectionCount)} báo cáo</Button></> : <Button variant="primary" onClick={onPrint} disabled={!counts.ready} className="whitespace-nowrap">In tất cả báo cáo sẵn sàng ({formatCount(counts.ready)})</Button>}</div>
    </div>
  </div>
}
