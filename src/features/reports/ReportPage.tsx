import { useEffect, useMemo, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Navigate, useLocation, useNavigationType, useParams, useSearchParams } from 'react-router-dom'
import { useBatch } from '@/app/providers/BatchProvider'
import { Button } from '@/components/ui/Button'
import { BackLink } from '@/components/ui/BackLink'
import { HealthReport } from './components/HealthReport'
import { MAX_PRINT_BATCH } from './print'
import { PATHS } from '@/app/router/paths'
import { PageLayout } from '@/components/layout/PageLayout'
import { RecoveryState } from '@/components/ui/RecoveryState'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { usePageTitle } from '@/hooks/usePageTitle'
import type { LabRecord } from '@/types/lab'
import { PrintCenter } from './print-center/PrintCenter'

export function ReportPage({ batchPrint = false }: { batchPrint?: boolean }) {
  const { batch, printSelection } = useBatch()
  const { recordId } = useParams()
  const [params] = useSearchParams()
  const location = useLocation()
  const navigationType = useNavigationType()
  useEffect(() => {
    if (navigationType === 'PUSH') document.getElementById('main-content')?.focus({ preventScroll: true })
  }, [location.pathname, navigationType])
  const partParam = params.get('part')
  const part = Number(partParam)
  const ready = useMemo(() => batch.records.filter(record => record.status === 'ready'), [batch])
  const parts = Math.ceil(ready.length / MAX_PRINT_BATCH)
  const invalidPart = partParam !== null && (!/^[1-9]\d*$/.test(partParam) || !Number.isSafeInteger(part) || part > parts)
  const requestedRecord = batch.records.find(record => record.id === recordId)
  const records = useMemo(() => {
    if (!batchPrint) return ready.filter(record => record.id === recordId)
    if (partParam !== null) return invalidPart ? [] : ready.slice((part - 1) * MAX_PRINT_BATCH, part * MAX_PRINT_BATCH)
    if (printSelection.length) return ready.filter(record => printSelection.includes(record.id)).slice(0, MAX_PRINT_BATCH)
    return ready.slice(0, MAX_PRINT_BATCH)
  }, [batchPrint, ready, recordId, partParam, invalidPart, part, printSelection])

  usePageTitle(records.length
    ? batchPrint ? 'Bao-cao-suc-khoe-A4' : `Bao-cao-${records[0].clientCode}`
    : !batchPrint && !requestedRecord
      ? '404 · Không tìm thấy trang · PhenoAge Report'
      : 'Báo cáo chưa sẵn sàng · PhenoAge Report')

  if (batchPrint && partParam === null && !printSelection.length && ready.length > MAX_PRINT_BATCH) return <Navigate to={`${PATHS.print}?part=1`} replace state={location.state} />
  if (batchPrint && invalidPart) return <PageLayout><RecoveryState code="!" title="Không tìm thấy phần báo cáo" description="Phần báo cáo không hợp lệ. Vui lòng quay lại danh sách và chọn phần cần in." /></PageLayout>
  if (!batchPrint && !requestedRecord) return <NotFoundPage reportMissing />
  if (!records.length) return <PageLayout><RecoveryState
    code="!"
    title={batchPrint ? 'Chưa có báo cáo sẵn sàng' : 'Hồ sơ chưa sẵn sàng'}
    description={batchPrint
      ? 'Tệp hiện tại chưa có hồ sơ đủ điều kiện in. Vui lòng kiểm tra danh sách hoặc nhập tệp kết quả mới.'
      : 'Hồ sơ này còn thiếu dữ liệu hoặc cần kiểm tra lại. Vui lòng xem chi tiết trong danh sách trước khi tạo báo cáo.'}
  /></PageLayout>

  return batchPrint
    ? <PrintCenter key={`${partParam}:${printSelection.join(',')}`} records={records} part={partParam === null ? undefined : part} parts={parts} selected={partParam === null && printSelection.length > 0} />
    : <PreparedReports key={recordId} records={records} />
}

function PreparedReports({ records }: { records: LabRecord[] }) {
  const [fontsReady, setFontsReady] = useState(false)
  const [printing, setPrinting] = useState(false)
  useEffect(() => {
    let active = true
    void document.fonts.ready.then(() => { if (active) setFontsReady(true) })
    return () => { active = false }
  }, [])
  return <main id="main-content" tabIndex={-1} className="report-page page-enter">
    <div className="report-actions no-print">
      <div className="report-actions-inner">
        <BackLink fallback={PATHS.home} />
        <Button variant="primary" disabled={!fontsReady || printing} className="gap-2" onClick={async () => {
          setPrinting(true)
          try { await document.fonts.ready; window.print() } finally { setPrinting(false) }
        }}>{(!fontsReady || printing) && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}{!fontsReady || printing ? 'Đang chuẩn bị…' : 'In / Lưu PDF'}</Button>
      </div>
    </div>
    <div className="report-stack" aria-busy={!fontsReady}>{records.map(record => <HealthReport key={record.id} record={record} animate />)}</div>
  </main>
}
