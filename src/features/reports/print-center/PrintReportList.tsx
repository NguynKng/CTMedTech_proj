import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatAge, formatCount, formatDate, round1 } from '@/lib/format'
import type { LabRecord } from '@/types/lab'

interface PrintReportListProps {
  records: LabRecord[]
  activeId: string
  included: Set<string>
  onActive: (index: number) => void
  onToggle: (id: string) => void
  onToggleAll: () => void
  pendingCount?: number
}

export function PrintReportList({ records, activeId, included, onActive, onToggle, onToggleAll, pendingCount = 0 }: PrintReportListProps) {
  const [search, setSearch] = useState('')
  const all = useRef<HTMLInputElement>(null)
  const active = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (all.current) all.current.indeterminate = included.size > 0 && included.size < records.length }, [included.size, records.length])
  useEffect(() => { active.current?.scrollIntoView({ block: 'nearest' }) }, [activeId, search])
  const filtered = records.filter(record => record.clientCode.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  return <nav className="print-report-list" aria-label="Danh sách báo cáo sẽ in">
    {pendingCount > 0 && <p className="print-pending-note">{formatCount(pendingCount)} báo cáo chờ duyệt không có trong danh sách in. <Link to="/?status=ready" className="text-link">Mở danh sách chờ duyệt</Link></p>}
    <div className="print-list-tools">
      <label className="search-field"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Tìm mã khách trong báo cáo" placeholder="Tìm mã khách…" value={search} onChange={event => setSearch(event.target.value)} /></label>
      <label className="print-select-all"><input ref={all} type="checkbox" checked={included.size === records.length} onChange={onToggleAll} />Chọn tất cả ({formatCount(included.size)}/{formatCount(records.length)})</label>
    </div>
    <ul className="print-list-rows">{filtered.map(record => {
      const diff = record.result ? round1(round1(record.result.biologicalAge) - round1(record.result.chronologicalAge)) : 0
      const difference = diff === 0 ? '≈ bằng tuổi' : `${diff < 0 ? '−' : '+'}${formatAge(Math.abs(diff))} năm`
      const isActive = record.id === activeId
      return <li key={record.id} className={`print-list-row${isActive ? ' is-active' : ''}${included.has(record.id) ? '' : ' is-excluded'}`}>
        <label className="checkbox-target"><input type="checkbox" aria-label={`In ${record.clientCode}`} checked={included.has(record.id)} onChange={() => onToggle(record.id)} /></label>
        <button ref={isActive ? active : undefined} type="button" aria-current={isActive ? 'true' : undefined} onClick={() => onActive(records.indexOf(record))}>
          <span className="print-row-title">{record.clientCode} · {formatDate(record.sampleDate)}</span>
          <span className="print-row-detail">{difference}{record.flags.length > 0 && <span className="print-row-flags"><span aria-hidden="true" />{formatCount(record.flags.length)} lưu ý</span>}</span>
        </button>
      </li>
    })}</ul>
    {!filtered.length && <p className="print-list-empty" role="status">Không tìm thấy báo cáo</p>}
  </nav>
}
