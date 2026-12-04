import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { formatCount } from '@/lib/format'
import type { LabRecord } from '@/types/lab'

export function ApproveRecordsModal({ records, onClose, onConfirm }: { records: LabRecord[]; onClose: () => void; onConfirm: () => void }) {
  return <Modal title={`Duyệt ${formatCount(records.length)} báo cáo`} onClose={onClose}>
    <p>Anh/Chị xác nhận đã xem số liệu gốc và các cờ của các hồ sơ sau:</p>
    <ul className="approval-code-list">{records.map(record => <li key={record.id}>{record.clientCode}</li>)}</ul>
    <div className="flex justify-end gap-3"><Button onClick={onClose}>Hủy</Button><Button variant="primary" onClick={onConfirm} disabled={!records.length}>Xác nhận duyệt</Button></div>
  </Modal>
}
