import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useBatch } from '../context/BatchContext'
import { Button } from '../components/ui/Button'
import { HealthReport } from '../components/report/HealthReport'

export function ReportPage({ batchPrint = false }: { batchPrint?: boolean }) {
  const { batch } = useBatch()
  const { recordId } = useParams()
  const records = batch?.records.filter(record => record.status === 'ready' && (batchPrint || record.id === recordId)) ?? []

  useEffect(() => {
    const previous = document.title
    document.title = batchPrint ? 'Bao-cao-suc-khoe-A4' : `Bao-cao-${records[0]?.clientCode ?? 'suc-khoe'}`
    return () => { document.title = previous }
  }, [batchPrint, records[0]?.clientCode])

  if (!batch) return <Navigate to="/" replace />
  if (!records.length) return <Navigate to="/records" replace />

  return <main id="main-content" tabIndex={-1} className="report-page page-enter">
    <div className="report-actions no-print">
      <Link to="/records" className="button button-secondary gap-2"><ArrowLeft size={18} aria-hidden="true" />Quay lại danh sách</Link>
      <Button variant="primary" onClick={async () => { await document.fonts.ready; window.print() }}>In / Lưu PDF{batchPrint ? ` (${records.length})` : ''}</Button>
    </div>
    {batchPrint && <p className="batch-print-note no-print">{records.length} báo cáo sẵn sàng · Mỗi báo cáo được in trên một trang A4 riêng.</p>}
    <div className="report-stack">{records.map(record => <HealthReport key={record.id} record={record} />)}</div>
  </main>
}
