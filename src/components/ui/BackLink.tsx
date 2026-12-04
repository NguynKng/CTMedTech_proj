import { ArrowLeft } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

/** Returns to the page the user came from (list with its query, or a review page); falls back for direct visits. */
export function BackLink({ fallback = '/', label, text = false }: { fallback?: string; label?: string; text?: boolean }) {
  const location = useLocation()
  const navigate = useNavigate()
  const from = typeof location.state?.from === 'string' ? location.state.from : undefined
  const fromIndex = location.state?.fromIndex
  const resolvedLabel = label ?? (from?.startsWith('/records/') ? 'Quay lại hồ sơ' : 'Quay lại danh sách')
  return <Link to={from || fallback} className={text ? 'mb-7 inline-flex min-h-10 items-center gap-2 text-sm text-muted hover:text-ink' : 'button button-secondary gap-2'} onClick={event => {
    if (from && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
      event.preventDefault()
      const index = window.history.state?.idx
      if (typeof index === 'number' && index > 0 && (fromIndex === undefined || index === fromIndex + 1)) navigate(-1)
      else navigate(from)
    }
  }}><ArrowLeft size={16} aria-hidden="true" />{resolvedLabel}</Link>
}
