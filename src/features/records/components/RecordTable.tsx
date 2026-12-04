import { useEffect, useRef } from 'react'
import type { CSSProperties, ReactNode, RefObject } from 'react'
import { ArrowRight, SearchX } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Button } from '@/components/ui/Button'
import { formatCount, formatDate } from '@/lib/format'
import type { LabRecord } from '@/types/lab'
import { reportPath, reviewPath } from '@/app/router/paths'
import { ApprovalTag } from '@/components/ui/ApprovalTag'
import { MAX_PRINT_BATCH } from '@/features/reports/print'
import { reasonSummary } from '../reason'

interface RecordTableProps {
  records: LabRecord[]
  isApproved: (id: string) => boolean
  selectedIds: string[]
  onSelection: (ids: string[]) => void
  onReset: () => void
  footer: ReactNode
  tableRef: RefObject<HTMLDivElement | null>
  pageSize: number
}

export function RecordTable({ records, isApproved, selectedIds, onSelection, onReset, footer, tableRef, pageSize }: RecordTableProps) {
  const location = useLocation()
  const checkbox = useRef<HTMLInputElement>(null)
  const ready = records.filter(record => record.status === 'ready')
  const selectedHere = ready.filter(record => selectedIds.includes(record.id))
  const allSelected = ready.length > 0 && selectedHere.length === ready.length
  useEffect(() => { if (checkbox.current) checkbox.current.indeterminate = selectedHere.length > 0 && !allSelected }, [selectedHere.length, allSelected])
  return <div ref={tableRef} className="table-container record-card" role="region" aria-label="Bảng hồ sơ">
    <div className="record-table-area" style={{ '--reserved-rows': Math.max(10, pageSize) } as CSSProperties}>
      <table className="record-table">
        <caption className="sr-only">Danh sách hồ sơ xét nghiệm và kết quả kiểm tra dữ liệu</caption>
        <thead><tr><th scope="col"><label className="checkbox-target"><input ref={checkbox} type="checkbox" aria-label="Chọn hồ sơ sẵn sàng trên trang" checked={allSelected} disabled={!ready.length || (!selectedHere.length && selectedIds.length >= MAX_PRINT_BATCH)} onChange={() => onSelection(allSelected ? selectedIds.filter(id => !ready.some(record => record.id === id)) : [...new Set([...selectedIds, ...ready.map(record => record.id)])].slice(0, MAX_PRINT_BATCH))} /></label></th><th scope="col">Mã khách</th><th scope="col">Ngày lấy mẫu</th><th scope="col">Trạng thái</th><th scope="col">Lý do</th><th scope="col"><span className="sr-only">Thao tác</span></th></tr></thead>
        <tbody>{records.map(record => {
          const checked = selectedIds.includes(record.id)
          const capped = !checked && selectedIds.length >= MAX_PRINT_BATCH
          const reason = reasonSummary(record)
          return <tr key={record.id}>
            <td className="selection-cell">{record.status === 'ready' && <label className="checkbox-target" title={capped ? 'Tối đa 50 báo cáo mỗi lần in' : undefined}><input type="checkbox" checked={checked} disabled={capped} aria-label={`Chọn ${record.clientCode}`} onChange={() => onSelection(checked ? selectedIds.filter(id => id !== record.id) : [...selectedIds, record.id])} /></label>}</td>
            <td className="code-cell font-medium">{record.clientCode || 'Chưa có mã'}</td>
            <td className="date-cell">{formatDate(record.sampleDate)}</td>
            <td className="status-cell"><span className="record-status-tags"><StatusBadge status={record.status} />{record.status === 'ready' && <ApprovalTag approved={isApproved(record.id)} />}</span></td>
            <td className="reason-cell">{record.issues.length ? <span className="reason-content" title={record.issues.map(issue => issue.message).join(' ')}><span className="reason-text">{reason.text}</span>{reason.extra > 0 && <span className="reason-count text-muted">(+{formatCount(reason.extra)})</span>}</span> : '—'}</td>
            <td className="action-cell text-right whitespace-nowrap"><Link to={record.status === 'ready' && isApproved(record.id) ? reportPath(record.id) : reviewPath(record.id)} state={{ from: location.pathname + location.search, fromIndex: window.history.state?.idx }} className="report-link">{record.status !== 'ready' ? 'Xem chi tiết' : isApproved(record.id) ? 'Xem báo cáo' : 'Xem và duyệt'} <ArrowRight size={17} aria-hidden="true" /></Link></td>
          </tr>
        })}</tbody>
      </table>
      {!records.length && <div className="record-empty" role="status"><SearchX size={32} strokeWidth={1.4} aria-hidden="true" /><p>Không tìm thấy hồ sơ phù hợp.</p><Button onClick={onReset}>Xóa bộ lọc</Button></div>}
    </div>
    {footer}
  </div>
}
