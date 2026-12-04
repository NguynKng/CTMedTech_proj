import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { formatCount } from '@/lib/format'
import type { LabRecord } from '@/types/lab'
import { MAX_PRINT_BATCH } from '@/features/reports/print'

export function PrintBatchModal({ records, onClose, onPart }: { records: LabRecord[]; onClose: () => void; onPart: (part: number) => void }) {
  const parts = Math.ceil(records.length / MAX_PRINT_BATCH)
  return <Modal title="In báo cáo sẵn sàng" onClose={onClose} wide>
    <p className="text-sm leading-relaxed text-muted">Có {formatCount(records.length)} báo cáo sẵn sàng. Để trình duyệt in ổn định, báo cáo được chia thành {formatCount(parts)} phần, mỗi phần tối đa 50 trang A4.</p>
    <ol className="print-parts">{Array.from({ length: parts }, (_, index) => {
      const part = records.slice(index * MAX_PRINT_BATCH, (index + 1) * MAX_PRINT_BATCH)
      return <li key={index}><strong>Phần {formatCount(index + 1)}</strong><span>{part[0].clientCode} → {part.at(-1)!.clientCode}</span><span>{formatCount(part.length)} báo cáo</span><Button onClick={() => onPart(index + 1)}>Mở để in</Button></li>
    })}</ol>
    <p className="text-sm text-muted">Mẹo: chọn khổ A4, tắt đầu trang/chân trang của trình duyệt.</p>
  </Modal>
}
