import { Check, Clock } from 'lucide-react'

export function ApprovalTag({ approved }: { approved: boolean }) {
  const Icon = approved ? Check : Clock
  return <span className={`approval-tag ${approved ? 'is-approved' : 'is-pending'}`}><Icon size={14} aria-hidden="true" />{approved ? 'Đã duyệt' : 'Chờ duyệt'}</span>
}
