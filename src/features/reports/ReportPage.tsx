import { useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { LoaderCircle } from 'lucide-react'
import { Navigate, useLocation, useNavigate, useNavigationType, useParams, useSearchParams } from 'react-router-dom'
import { useBatch } from '@/app/providers/BatchProvider'
import { Button } from '@/components/ui/Button'
import { BackLink } from '@/components/ui/BackLink'
import { HealthReport } from './components/HealthReport'
import { SheetSkeleton } from './components/ReportSkeleton'
import { MAX_PRINT_BATCH } from './print'
import { PATHS } from '@/app/router/paths'
import { PageLayout } from '@/components/layout/PageLayout'
import { RecoveryState } from '@/components/ui/RecoveryState'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { usePageTitle } from '@/hooks/usePageTitle'
import { formatCount } from '@/lib/format'
import type { LabRecord } from '@/types/lab'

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

  return <PreparedReports key={batchPrint ? `${location.search}:${printSelection.join(',')}` : recordId} records={records} batchPrint={batchPrint} part={partParam === null ? undefined : part} parts={parts} selected={partParam === null && printSelection.length > 0} />
}

function PreparedReports({ records, batchPrint, part, parts, selected }: { records: LabRecord[]; batchPrint: boolean; part?: number; parts: number; selected: boolean }) {
  const [mounted, setMounted] = useState(batchPrint ? 0 : records.length)
  const [fontsReady, setFontsReady] = useState(false)
  const [printing, setPrinting] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  useEffect(() => {
    let active = true
    void document.fonts.ready.then(() => { if (active) setFontsReady(true) })
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (!batchPrint || mounted >= records.length) return
    const frame = requestAnimationFrame(() => setMounted(count => Math.min(count + 5, records.length)))
    return () => cancelAnimationFrame(frame)
  }, [batchPrint, mounted, records.length])
  useEffect(() => {
    // Browser Ctrl+P must also print every sheet, even during preparation.
    const beforePrint = () => flushSync(() => setMounted(records.length))
    window.addEventListener('beforeprint', beforePrint)
    return () => window.removeEventListener('beforeprint', beforePrint)
  }, [records.length])
  const preparing = mounted < records.length || !fontsReady
  function changePart(next: number) {
    navigate(`${PATHS.print}?part=${next}`, { replace: true, state: location.state })
  }
  return <main id="main-content" tabIndex={-1} className="report-page page-enter">
    <div className="report-actions no-print">
      <div className="report-actions-inner">
        <BackLink fallback={PATHS.home} />
        {batchPrint && <span className="print-part-label">{part ? `Phần ${formatCount(part)}/${formatCount(parts)} · ${formatCount(records.length)} báo cáo` : selected ? `${formatCount(records.length)} báo cáo đã chọn` : `${formatCount(records.length)} báo cáo`}</span>}
        {part && <div className="flex gap-2"><Button disabled={part === 1} onClick={() => changePart(part - 1)} aria-label="Phần trước">‹</Button><Button disabled={part === parts} onClick={() => changePart(part + 1)} aria-label="Phần sau">›</Button></div>}
        <Button variant="primary" disabled={preparing || printing} className="gap-2" onClick={async () => {
          setPrinting(true)
          try { await document.fonts.ready; window.print() } finally { setPrinting(false) }
        }}>{(preparing || printing) && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}{preparing || printing ? 'Đang chuẩn bị…' : `In / Lưu PDF${batchPrint ? ` (${formatCount(records.length)})` : ''}`}</Button>
      </div>
      {batchPrint && <div className="print-progress" role="status"><p>{preparing ? `Đang chuẩn bị báo cáo ${formatCount(mounted)}/${formatCount(records.length)}…` : `Đã chuẩn bị ${formatCount(records.length)} báo cáo, sẵn sàng in.`}</p><progress value={mounted} max={records.length} aria-label="Tiến độ chuẩn bị báo cáo" /></div>}
    </div>
    {batchPrint && <p className="batch-print-note no-print">{formatCount(records.length)} báo cáo sẵn sàng · Mỗi báo cáo được in trên một trang A4 riêng.</p>}
    <div className={`report-stack ${batchPrint ? 'batch-report-stack' : ''}`} aria-busy={preparing}>{records.map((record, index) => index < mounted ? <HealthReport key={record.id} record={record} animate={!batchPrint} /> : <SheetSkeleton key={record.id} />)}</div>
  </main>
}
