import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { formatCount } from '@/lib/format'
import type { LabRecord } from '@/types/lab'
import { HealthReport } from '../components/HealthReport'

interface PrintPreviewProps {
  record: LabRecord
  index: number
  total: number
  included: boolean
  onInclude: () => void
  onActive: (index: number) => void
}

export function PrintPreview({ record, index, total, included, onInclude, onActive }: PrintPreviewProps) {
  const area = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState('fit')
  const [size, setSize] = useState({ scale: 0.5, width: 794, height: 1123 })
  useEffect(() => { area.current?.scrollTo({ top: 0, left: 0 }) }, [record.id, zoom])
  useEffect(() => {
    const stage = area.current
    const page = sheet.current
    if (!stage || !page) return
    const measure = () => {
      const width = page.offsetWidth
      const height = page.offsetHeight
      const availableWidth = Math.max(1, stage.clientWidth - 32)
      const mobile = window.matchMedia('(max-width: 767px)').matches
      const scale = zoom === 'actual' ? 1 : mobile ? availableWidth / width : Math.min((stage.clientHeight - 32) / height, availableWidth / width, 1)
      setSize({ scale: Math.max(0.01, scale), width, height })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    observer.observe(page)
    measure()
    return () => observer.disconnect()
  }, [zoom])

  return <section className={`print-preview${zoom === 'actual' ? ' is-actual' : ''}`} aria-label={`Xem trước báo cáo ${index + 1} trên ${total}`}>
    <div className="print-excluded-banner">{!included && <><span>Báo cáo này sẽ không được in</span><button className="text-link" onClick={onInclude}>Thêm lại</button></>}</div>
    <div ref={area} className="print-preview-stage">
      <div className="print-scaled-page" style={{ width: size.width * size.scale, height: size.height * size.scale }}>
        <div ref={sheet} className="print-preview-sheet" style={{ transform: `scale(${size.scale})` }}><HealthReport record={record} /></div>
      </div>
    </div>
    <div className="print-preview-footer">
      <div className="print-preview-navigation"><Button disabled={index === 0} onClick={() => onActive(index - 1)}>‹ Trước</Button><span aria-live="polite">Báo cáo {formatCount(index + 1)} / {formatCount(total)}</span><Button disabled={index === total - 1} onClick={() => onActive(index + 1)}>Sau ›</Button></div>
      <label className="print-zoom"><span className="sr-only">Thu phóng</span><select aria-label="Thu phóng" value={zoom} onChange={event => setZoom(event.target.value)}><option value="fit">Vừa trang</option><option value="actual">100%</option></select></label>
      <p id="print-keyboard-hint">Dùng phím ← → để chuyển báo cáo</p>
      <span className="sr-only">Phím Home đến báo cáo đầu, End đến báo cáo cuối.</span>
    </div>
  </section>
}
