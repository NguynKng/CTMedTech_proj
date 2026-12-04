import { ArrowRight, SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatDate } from '@/lib/format'
import type { LabRecord } from '@/types/lab'
import { reportPath } from '@/app/router/paths'

interface RecordTableProps { records: LabRecord[]; onDetails: (record: LabRecord) => void }

export function RecordTable({ records, onDetails }: RecordTableProps) {
  return <div className="table-container" role="region" aria-label="Bảng hồ sơ, có thể cuộn ngang trên màn hình nhỏ" tabIndex={0}>
    <table className="record-table">
      <caption className="sr-only">Danh sách hồ sơ xét nghiệm và kết quả kiểm tra dữ liệu</caption>
      <thead><tr><th scope="col">Mã khách</th><th scope="col">Ngày lấy mẫu</th><th scope="col">Trạng thái</th><th scope="col">Lý do</th><th scope="col"><span className="sr-only">Thao tác</span></th></tr></thead>
      <tbody>{records.map(record => <tr key={record.id}>
        <td className="font-medium whitespace-nowrap">{record.clientCode || 'Chưa có mã'}</td>
        <td className="whitespace-nowrap">{formatDate(record.sampleDate)}</td>
        <td><StatusBadge status={record.status} /></td>
        <td className="reason-cell">{record.issues.length ? <span>{record.issues[0].message}{record.issues.length > 1 && <span className="ml-1 text-muted">(+{record.issues.length - 1})</span>}</span> : '—'}</td>
        <td className="text-right whitespace-nowrap">
          {record.status === 'ready' ? <Link to={reportPath(record.id)} className="report-link">Xem báo cáo <ArrowRight size={17} aria-hidden="true" /></Link>
            : <button onClick={() => onDetails(record)} className="text-link text-muted">Xem chi tiết</button>}
        </td>
      </tr>)}</tbody>
    </table>
    {!records.length && <div className="flex flex-col items-center gap-3 px-6 py-16 text-muted" role="status"><SearchX size={32} strokeWidth={1.4} /><p>Không tìm thấy hồ sơ phù hợp.</p><p className="text-sm">Thử mã khách khác hoặc chọn “Tất cả”.</p></div>}
  </div>
}
