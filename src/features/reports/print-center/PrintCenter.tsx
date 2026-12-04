import { useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { LoaderCircle } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { PATHS } from '@/app/router/paths'
import { BackLink } from '@/components/ui/BackLink'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { formatCount } from '@/lib/format'
import type { LabRecord } from '@/types/lab'
import { HealthReport } from '../components/HealthReport'
import { PrintReportList } from './PrintReportList'
import { PrintPreview } from './PrintPreview'

interface PrintCenterProps { records: LabRecord[]; part?: number; parts: number; selected: boolean; pendingCount?: number }

export function PrintCenter({ records, part, parts, selected, pendingCount = 0 }: PrintCenterProps) {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const view = params.get('view')
  const requested = Number(view)
  const valid = view !== null && /^[1-9]\d*$/.test(view) && Number.isSafeInteger(requested) && requested <= records.length
  const index = valid ? requested - 1 : 0
  const [included, setIncluded] = useState(() => new Set(records.map(record => record.id)))
  const [mounted, setMounted] = useState(0)
  const [fontsReady, setFontsReady] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [help, setHelp] = useState(false)
  const [picker, setPicker] = useState(false)
  const record = records[index]
  const onActive = useCallback((next: number) => {
    setParams(previous => {
      const updated = new URLSearchParams(previous)
      updated.set('view', String(Math.max(0, Math.min(records.length - 1, next)) + 1))
      return updated
    }, { replace: true, state: location.state, preventScrollReset: true })
  }, [setParams, records.length, location.state])
  useEffect(() => { if (view !== null && !valid) onActive(0) }, [view, valid, onActive])
  useEffect(() => {
    let active = true
    void document.fonts.ready.then(() => { if (active) setFontsReady(true) })
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (mounted >= records.length) return
    const frame = requestAnimationFrame(() => setMounted(count => Math.min(count + 5, records.length)))
    return () => cancelAnimationFrame(frame)
  }, [mounted, records.length])
  useEffect(() => {
    const beforePrint = () => flushSync(() => setMounted(records.length))
    window.addEventListener('beforeprint', beforePrint)
    return () => window.removeEventListener('beforeprint', beforePrint)
  }, [records.length])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || help || picker || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]')) return
      const next = event.key === 'ArrowLeft' ? index - 1 : event.key === 'ArrowRight' ? index + 1 : event.key === 'Home' ? 0 : event.key === 'End' ? records.length - 1 : null
      if (next === null) return
      event.preventDefault()
      onActive(next)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, records.length, onActive, help, picker])
  const toggle = (id: string) => setIncluded(previous => {
    const next = new Set(previous)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  const listProps = { pendingCount, records, activeId: record.id, included, onActive, onToggle: toggle, onToggleAll: () => setIncluded(included.size === records.length ? new Set() : new Set(records.map(item => item.id))) }
  const preparing = mounted < records.length || !fontsReady
  const changePart = (next: number) => navigate(`${PATHS.print}?part=${next}`, { replace: true, state: location.state })

  return <main id="main-content" tabIndex={-1} className="print-center">
    <div className="print-center-ui no-print">
      <div className="report-actions print-center-toolbar">
        <BackLink fallback={PATHS.home} />
        <div className="print-center-heading"><h1>In báo cáo</h1><span className="print-part-label">{part ? `Phần ${formatCount(part)}/${formatCount(parts)}` : selected ? `${formatCount(records.length)} báo cáo đã chọn` : `${formatCount(records.length)} báo cáo`}</span>{part && <div className="print-part-buttons"><Button disabled={part === 1} onClick={() => changePart(part - 1)} aria-label="Phần trước">‹</Button><Button disabled={part === parts} onClick={() => changePart(part + 1)} aria-label="Phần sau">›</Button></div>}</div>
        <div className="print-center-actions"><button className="text-link print-help" onClick={() => setHelp(true)}>Hướng dẫn in</button><span className="print-included-count">{formatCount(included.size)}/{formatCount(records.length)} được chọn</span><Button variant="primary" disabled={preparing || printing || !included.size} title={!included.size ? 'Chọn ít nhất 1 báo cáo' : undefined} onClick={async () => {
          setPrinting(true)
          try { await document.fonts.ready; window.print() } finally { setPrinting(false) }
        }}>{(preparing || printing) && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}{preparing ? `Đang chuẩn bị ${formatCount(mounted)}/${formatCount(records.length)}…` : printing ? 'Đang chuẩn bị…' : `In / Lưu PDF (${formatCount(included.size)})`}</Button></div>
        {preparing && <progress className="print-center-progress" value={fontsReady ? mounted : 0} max={records.length} aria-label="Tiến độ chuẩn bị báo cáo" />}
      </div>
      <div className="print-center-body">
        <aside className="print-center-sidebar"><PrintReportList {...listProps} /></aside>
        <button className="print-mobile-picker" aria-haspopup="dialog" onClick={() => setPicker(true)}>Báo cáo {index + 1}/{records.length} · {record.clientCode} <span aria-hidden="true">▾</span></button>
        <PrintPreview record={record} index={index} total={records.length} included={included.has(record.id)} onInclude={() => toggle(record.id)} onActive={onActive} />
      </div>
      {help && <Modal title="Hướng dẫn in" onClose={() => setHelp(false)}><ol className="help-steps"><li>Chọn khổ A4.</li><li>Chọn lề mặc định.</li><li>Tắt “Đầu trang và chân trang”. Chọn “Lưu dưới dạng PDF” để lưu tệp.</li></ol></Modal>}
      {picker && <Modal title="Chọn báo cáo" onClose={() => setPicker(false)}><PrintReportList {...listProps} onActive={next => { onActive(next); setPicker(false) }} /></Modal>}
    </div>
    <div className="print-sheets" aria-busy={preparing}>{records.slice(0, mounted).filter(item => included.has(item.id)).map(item => <HealthReport key={item.id} record={item} />)}</div>
  </main>
}
