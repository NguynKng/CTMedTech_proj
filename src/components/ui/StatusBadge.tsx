import { Check, CircleAlert, TriangleAlert } from 'lucide-react'
import type { RecordStatus } from '../../types/lab'

export const STATUS_CONFIG = {
  ready: { label: 'Sẵn sàng', Icon: Check },
  missing: { label: 'Thiếu dữ liệu', Icon: CircleAlert },
  review: { label: 'Cần kiểm tra lại', Icon: TriangleAlert },
} as const

export function StatusBadge({ status }: { status: RecordStatus }) {
  const { label, Icon } = STATUS_CONFIG[status]
  return <span className={`status-badge status-${status}`}><Icon size={17} strokeWidth={1.8} aria-hidden="true" />{label}</span>
}
