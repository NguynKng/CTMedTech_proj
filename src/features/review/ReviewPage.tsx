import { useEffect } from 'react'
import { CircleAlert } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useBatch } from '@/app/providers/BatchProvider'
import { reportPath, reviewPath } from '@/app/router/paths'
import { BackLink } from '@/components/ui/BackLink'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ApprovalTag } from '@/components/ui/ApprovalTag'
import { ScaledSheet } from '@/components/ui/ScaledSheet'
import { useToast } from '@/components/ui/Toast'
import { HealthReport } from '@/features/reports/components/HealthReport'
import { DoctorNotes } from '@/features/reports/components/DoctorNotes'
import { parseRecordQuery } from '@/features/records/pagination'
import { filterRecords } from '@/features/records/filterRecords'
import { formatAge, formatDate, formatImportTime, round1 } from '@/lib/format'
import { usePageTitle } from '@/hooks/usePageTitle'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ReviewBiomarkerTable } from './components/ReviewBiomarkerTable'

export function ReviewPage() {
  const { batch, approvals, approve, unapprove, isApproved, lastListUrl } = useBatch()
  const { recordId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const record = batch.records.find(item => item.id === recordId)
  const from = typeof location.state?.from === 'string' && /^\/(?:\?|$)/.test(location.state.from) ? location.state.from : lastListUrl
  const order = filterRecords(batch.records, parseRecordQuery(new URLSearchParams(from.split('?')[1])))
  const index = order.findIndex(item => item.id === recordId)
  const previous = order[index - 1]
  const next = index < 0 ? undefined : order[index + 1]
  const returnState = { from, fromIndex: location.state?.fromIndex }
  const reportState = { from: location.pathname, fromIndex: window.history.state?.idx, listFrom: from }
  const approved = record ? approvals[record.id] : undefined
  const pendingNext = [...order.slice(index + 1), ...order.slice(0, Math.max(0, index))].find(item => item.id !== recordId && item.status === 'ready' && !isApproved(item.id))
  usePageTitle(record ? `Hồ sơ ${record.clientCode} · PhenoAge Report` : '404 · Không tìm thấy trang · PhenoAge Report')
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]')) return
      const target = ['[', 'j'].includes(event.key.toLowerCase()) ? previous : [']', 'k'].includes(event.key.toLowerCase()) ? next : undefined
      if (!target) return
      event.preventDefault()
      navigate(reviewPath(target.id), { state: { from, fromIndex: location.state?.fromIndex } })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previous, next, from, location.state?.fromIndex, navigate])
  if (!record) return <NotFoundPage reportMissing />
  const ready = record.status === 'ready' && record.result !== null
  const chrono = record.result ? round1(record.result.chronologicalAge) : 0
  const bio = record.result ? round1(record.result.biologicalAge) : 0
  const diff = round1(bio - chrono)
  const approveRecord = () => {
    approve([record.id])
    showToast({ message: `Đã duyệt ${record.clientCode}`, action: { label: 'Hoàn tác', onClick: () => unapprove(record.id) } })
  }
  return <main id="main-content" tabIndex={-1} className="review-page">
    <div className="review-toolbar no-print">
      <BackLink fallback={lastListUrl} />
      <nav className="review-navigator" aria-label="Chuyển hồ sơ">
        <div>{previous ? <Link to={reviewPath(previous.id)} state={returnState} aria-label={`Hồ sơ trước ${previous.clientCode}`}>‹ {previous.clientCode}</Link> : <span aria-hidden="true">‹</span>}
          <span aria-live="polite">Hồ sơ {index < 0 ? '—' : index + 1}/{order.length}</span>
          {next ? <Link to={reviewPath(next.id)} state={returnState} aria-label={`Hồ sơ sau ${next.clientCode}`}>{next.clientCode} ›</Link> : <span aria-hidden="true">›</span>}</div>
        <p>Phím [ / J: trước · ] / K: sau</p>
      </nav>
      {ready && <div className="review-toolbar-actions">{approved ? <>
        <Button onClick={() => { unapprove(record.id); showToast({ message: `Đã bỏ duyệt ${record.clientCode}` }) }}>Bỏ duyệt</Button>
        <Link className="button button-primary" to={reportPath(record.id)} state={reportState}>Xem báo cáo</Link>
      </> : <>
        {pendingNext && <Button variant="text" className="approve-next" onClick={() => { approveRecord(); navigate(reviewPath(pendingNext.id), { state: returnState }) }}>Duyệt và mở hồ sơ chờ duyệt tiếp theo</Button>}
        <Button variant="primary" onClick={approveRecord}>Duyệt báo cáo</Button>
      </>}</div>}
    </div>
    <div className="review-identity">
      <div className="review-identity-heading"><h1>{record.clientCode || 'Chưa có mã'}</h1>{record.fullName && <span>· {record.fullName}</span>}<StatusBadge status={record.status} />{ready && <ApprovalTag approved={Boolean(approved)} />}</div>
      <p>Ngày sinh {formatDate(record.dateOfBirth)} · {record.raw.sex === 'F' ? 'Nữ' : record.raw.sex === 'M' ? 'Nam' : record.raw.sex || '—'} · Lấy mẫu {formatDate(record.sampleDate)} · Bản ghi {record.rowNumber}</p>
    </div>
    <div className={`review-grid${ready ? '' : ' review-grid-issues'}`}>
      <div className="review-main">
        {ready && <section className="review-card"><h2>Kết quả tính</h2><dl className="review-stats">
          <div><dt>Tuổi theo năm sinh</dt><dd>{formatAge(chrono)}</dd></div>
          <div><dt>Tuổi sinh học (PhenoAge)</dt><dd>{formatAge(bio)}</dd></div>
          <div><dt>Chênh lệch</dt><dd>{diff > 0 ? '+' : diff < 0 ? '−' : '±'}{formatAge(Math.abs(diff))} <span>năm</span></dd></div>
        </dl></section>}
        <section className="review-card review-table-card"><h2>Số liệu xét nghiệm</h2><ReviewBiomarkerTable record={record} /></section>
        {!ready && <section className="review-card review-issues"><h2>Vấn đề cần xử lý</h2><ul>{record.issues.map((issue, i) => <li key={`${issue.field}-${i}`}><CircleAlert size={18} aria-hidden="true" /><span>{issue.message}</span></li>)}</ul>
          <p>Vui lòng kiểm tra với phòng xét nghiệm, cập nhật tệp nguồn rồi nhập lại. Hệ thống giữ nguyên số liệu gốc và chưa tạo báo cáo cho hồ sơ này.</p>
        </section>}
      </div>
      {ready && <aside className="review-rail">
        <section className="review-card review-preview-card"><h2>Xem trước báo cáo</h2><div className="review-preview no-print" aria-hidden="true" inert><ScaledSheet fit="page" resetKey={record.id} className="review-preview-stage"><HealthReport record={record} /></ScaledSheet></div><Link to={reportPath(record.id)} state={reportState} className="report-link">Mở báo cáo →</Link></section>
        <div className="review-card review-flags"><DoctorNotes flags={record.flags} /></div>
        <section className="review-card review-approval"><h2>Duyệt</h2><ApprovalTag approved={Boolean(approved)} /><p>{approved ? `Đã duyệt lúc ${formatImportTime(approved.approvedAt)}` : 'Báo cáo chỉ in được sau khi bác sĩ duyệt.'}</p></section>
      </aside>}
    </div>
  </main>
}
