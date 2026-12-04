import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

// Both previews use the same A4 document geometry and responsive fitting logic.
export function ScaledSheet({ children, actual = false, fit = 'responsive', resetKey, className = '' }: {
  children: ReactNode
  actual?: boolean
  fit?: 'responsive' | 'page'
  resetKey: string
  className?: string
}) {
  const area = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ scale: 0.5, width: 794, height: 1123 })
  useEffect(() => { area.current?.scrollTo({ top: 0, left: 0 }) }, [resetKey, actual])
  useEffect(() => {
    const stage = area.current
    const page = sheet.current
    if (!stage || !page) return
    const measure = () => {
      const width = page.offsetWidth
      const height = page.offsetHeight
      const availableWidth = Math.max(1, stage.clientWidth - 32)
      const mobile = window.matchMedia('(max-width: 767px)').matches
      const scale = actual ? 1 : mobile && fit === 'responsive' ? availableWidth / width : Math.min((stage.clientHeight - 32) / height, availableWidth / width, 1)
      setSize({ scale: Math.max(0.01, scale), width, height })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    observer.observe(page)
    measure()
    return () => observer.disconnect()
  }, [actual, fit])
  return <div ref={area} className={`print-preview-stage ${className}`}>
    <div className="print-scaled-page" style={{ width: size.width * size.scale, height: size.height * size.scale }}>
      <div ref={sheet} className="print-preview-sheet" style={{ transform: `scale(${size.scale})` }}>{children}</div>
    </div>
  </div>
}
