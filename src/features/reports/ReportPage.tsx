import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useBatch } from '@/app/providers/BatchProvider'
import { Button } from '@/components/ui/Button'
import { HealthReport } from '@/features/reports/components/HealthReport'
import { PATHS } from '@/app/router/paths'
import { PageLayout } from '@/components/layout/PageLayout'
import { RecoveryState } from '@/components/ui/RecoveryState'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { usePageTitle } from '@/hooks/usePageTitle'

export function ReportPage({ batchPrint = false }: { batchPrint?: boolean }) {
  const { batch } = useBatch()
  const { recordId } = useParams()
  const requestedRecord = batch.records.find(record => record.id === recordId)
  const records = batch.records.filter(record => record.status === 'ready' && (batchPrint || record.id === recordId))

  usePageTitle(records.length
    ? batchPrint ? 'Bao-cao-suc-khoe-A4' : `Bao-cao-${records[0].clientCode}`
    : !batchPrint && !requestedRecord
      ? '404 · Không tìm thấy trang · PhenoAge Report'
      : 'Báo cáo chưa sẵn sàng · PhenoAge Report')

  if (!batchPrint && !requestedRecord) return <NotFoundPage reportMissing />
  if (!records.length) return <PageLayout><RecoveryState
    code="!"
    title={batchPrint ? 'Chưa có báo cáo sẵn sàng' : 'Hồ sơ chưa sẵn sàng'}
    description={batchPrint
      ? 'Tệp hiện tại chưa có hồ sơ đủ điều kiện in. Vui lòng kiểm tra danh sách hoặc nhập tệp kết quả mới.'
      : 'Hồ sơ này còn thiếu dữ liệu hoặc cần kiểm tra lại. Vui lòng xem chi tiết trong danh sách trước khi tạo báo cáo.'}
  /></PageLayout>

  return <main id="main-content" tabIndex={-1} className="report-page page-enter">
    <div className="report-actions no-print">
      <Link to={PATHS.home} className="button button-secondary gap-2"><ArrowLeft size={16} aria-hidden="true" />Quay lại danh sách</Link>
      <Button variant="primary" onClick={async () => { await document.fonts.ready; window.print() }}>In / Lưu PDF{batchPrint ? ` (${records.length})` : ''}</Button>
    </div>
    {batchPrint && <p className="batch-print-note no-print">{records.length} báo cáo sẵn sàng · Mỗi báo cáo được in trên một trang A4 riêng.</p>}
    <div className="report-stack">{records.map(record => <HealthReport key={record.id} record={record} />)}</div>
  </main>
}
