import { useEffect, useMemo, useState } from 'react'
import { LoaderCircle, ShieldAlert } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigationType, useParams, useSearchParams } from 'react-router-dom'
import { useBatch } from '@/app/providers/BatchProvider'
import { Button } from '@/components/ui/Button'
import { BackLink } from '@/components/ui/BackLink'
import { HealthReport } from './components/HealthReport'
import { MAX_PRINT_BATCH } from './print'
import { PATHS, reviewPath } from '@/app/router/paths'
import { RecoveryState } from '@/components/ui/RecoveryState'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { usePageTitle } from '@/hooks/usePageTitle'
import { formatCount } from '@/lib/format'
import type { LabRecord } from '@/types/lab'
import { PrintCenter } from './print-center/PrintCenter'

export function ReportPage({ batchPrint = false }: { batchPrint?: boolean }) {
  const { batch, printSelection, isApproved } = useBatch()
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
  // Batch printing only ever contains reports a doctor has approved.
  const approved = useMemo(() => ready.filter(record => isApproved(record.id)), [ready, isApproved])
  const pendingCount = ready.length - approved.length
  const parts = Math.ceil(approved.length / MAX_PRINT_BATCH)
  const invalidPart = partParam !== null && (!/^[1-9]\d*$/.test(partParam) || !Number.isSafeInteger(part) || part > parts)
  const requestedRecord = batch.records.find(record => record.id === recordId)
  const records = useMemo(() => {
    if (!batchPrint) return ready.filter(record => record.id === recordId)
    if (partParam !== null) return invalidPart ? [] : approved.slice((part - 1) * MAX_PRINT_BATCH, part * MAX_PRINT_BATCH)
    if (printSelection.length) return approved.filter(record => printSelection.includes(record.id)).slice(0, MAX_PRINT_BATCH)
    return approved.slice(0, MAX_PRINT_BATCH)
  }, [batchPrint, ready, approved, recordId, partParam, invalidPart, part, printSelection])

  usePageTitle(records.length
    ? batchPrint ? 'Bao-cao-suc-khoe-A4' : `Bao-cao-${records[0].clientCode}`
    : !batchPrint && !requestedRecord
      ? '404 · Không tìm thấy trang · PhenoAge Report'
      : 'Báo cáo chưa sẵn sàng · PhenoAge Report')

  if (batchPrint && partParam === null && !printSelection.length && approved.length > MAX_PRINT_BATCH) return <Navigate to={`${PATHS.print}?part=1`} replace state={location.state} />
  if (batchPrint && invalidPart) return <RecoveryState code="!" title="Không tìm thấy phần báo cáo" description="Phần báo cáo không hợp lệ. Vui lòng quay lại danh sách và chọn phần cần in." />
  if (!batchPrint && !requestedRecord) return <NotFoundPage reportMissing />
  if (!records.length) return <RecoveryState
    code="!"
    title={!batchPrint ? 'Hồ sơ chưa sẵn sàng' : pendingCount ? 'Chưa có báo cáo nào được duyệt' : 'Chưa có báo cáo sẵn sàng'}
    description={!batchPrint
      ? 'Hồ sơ này còn thiếu dữ liệu hoặc cần kiểm tra lại. Vui lòng xem chi tiết trong danh sách trước khi tạo báo cáo.'
      : pendingCount
        ? `Có ${formatCount(pendingCount)} hồ sơ sẵn sàng đang chờ bác sĩ duyệt. Mở hồ sơ bằng “Xem và duyệt”, kiểm tra số liệu gốc rồi bấm “Duyệt báo cáo”.`
        : 'Tệp hiện tại chưa có hồ sơ đủ điều kiện in. Vui lòng kiểm tra danh sách hoặc nhập tệp kết quả mới.'}
  />

  return batchPrint
    ? <PrintCenter key={`${partParam}:${printSelection.join(',')}`} records={records} part={partParam === null ? undefined : part} parts={parts} selected={partParam === null && printSelection.length > 0} pendingCount={pendingCount} />
    : <PreparedReport key={recordId} record={records[0]} approved={isApproved(records[0].id)} />
}

function PreparedReport({ record, approved }: { record: LabRecord; approved: boolean }) {
  const location = useLocation()
  const [fontsReady, setFontsReady] = useState(false)
  const [printing, setPrinting] = useState(false)
  useEffect(() => {
    let active = true
    void document.fonts.ready.then(() => { if (active) setFontsReady(true) })
    return () => { active = false }
  }, [])
  const busy = approved && (!fontsReady || printing)
  // The review page is the natural "back" for a report opened from it; keep the list it came from.
  // ReviewPage only accepts a list URL as `from` and otherwise falls back to the last list the doctor used.
  const reviewState = { from: location.state?.listFrom ?? location.state?.from }
  return <main id="main-content" tabIndex={-1} className={`report-page page-enter${approved ? '' : ' report-unapproved'}`}>
    <div className="report-actions no-print">
      <div className="report-actions-inner">
        <BackLink fallback={PATHS.home} />
        <div className="report-actions-end">
          <Link to={reviewPath(record.id)} state={reviewState} className="button button-secondary">Số liệu gốc</Link>
          <Button variant="primary" disabled={!approved || busy} title={approved ? undefined : 'Cần bác sĩ duyệt trước khi in'} className="gap-2" onClick={async () => {
            setPrinting(true)
            try { await document.fonts.ready; window.print() } finally { setPrinting(false) }
          }}>{busy && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}{busy ? 'Đang chuẩn bị…' : 'In / Lưu PDF'}</Button>
        </div>
      </div>
    </div>
    {!approved && <div className="approval-banner no-print" role="status">
      <ShieldAlert size={20} aria-hidden="true" />
      <p><strong>Báo cáo chưa được bác sĩ duyệt.</strong> Chỉ in được sau khi duyệt.</p>
      <Link to={reviewPath(record.id)} state={reviewState} className="button button-secondary">Mở màn hình duyệt</Link>
    </div>}
    <p className="print-blocked-note">Báo cáo chưa được duyệt.</p>
    <div className="report-stack" aria-busy={approved && !fontsReady}><HealthReport record={record} animate /></div>
  </main>
}
