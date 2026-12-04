import { CircleAlert } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { BIOMARKERS } from '@/lib/biomarkers'
import { formatDate, formatNumber } from '@/lib/format'
import type { LabRecord } from '@/types/lab'

export function RecordDetails({ record, onClose }: { record: LabRecord; onClose: () => void }) {
  return <Modal title={`Chi tiết hồ sơ ${record.clientCode || 'chưa có mã'}`} onClose={onClose} wide>
    <div className="mb-5 flex flex-wrap items-center gap-3"><StatusBadge status={record.status} /><span className="text-sm text-muted">Bản ghi {record.rowNumber} · Lấy mẫu: {formatDate(record.sampleDate)}</span></div>
    <div className="mb-6 rounded-lg border border-line bg-canvas-soft p-4">
      <h3 className="mb-3 font-medium">Cần bổ sung hoặc xác minh</h3>
      <ul className="space-y-3">{record.issues.map((issue, index) => <li key={`${issue.field}-${index}`} className="flex gap-2.5 text-sm leading-relaxed"><CircleAlert className="mt-0.5 shrink-0 text-amber-700" size={18} aria-hidden="true" /><span>{issue.message}</span></li>)}</ul>
    </div>
    <h3 className="mb-3 font-medium">Đối chiếu số liệu xét nghiệm</h3>
    <div className="table-container"><table className="detail-table">
      <thead><tr><th scope="col">Chỉ số</th><th scope="col">Giá trị gốc</th><th scope="col">Đơn vị chuẩn</th></tr></thead>
      <tbody>{BIOMARKERS.map(marker => <tr key={marker.key}>
        <th scope="row">{marker.label}</th>
        <td>{record.raw[marker.key] || 'Chưa có'} {marker.unitColumn ? record.raw[marker.unitColumn] : marker.unit}</td>
        <td>{record.values[marker.key] !== undefined ? `${formatNumber(record.values[marker.key]!)} ${marker.unit}` : '—'}</td>
      </tr>)}</tbody>
    </table></div>
    <p className="mt-4 text-sm leading-relaxed text-muted">Vui lòng kiểm tra với phòng xét nghiệm, cập nhật tệp nguồn rồi nhập lại. Hệ thống giữ nguyên số liệu gốc và chưa tạo báo cáo cho hồ sơ này.</p>
  </Modal>
}
