import type { LabRecord } from '@/types/lab'

export function reasonSummary(record: LabRecord): { text: string; extra: number } {
  const missing = record.issues.filter(issue => issue.kind === 'missing')
  const review = record.issues.filter(issue => issue.kind === 'review')
  if (record.status === 'missing') return { text: `Thiếu: ${missing.map(issue => issue.short ?? issue.message).join(', ')}`, extra: 0 }
  if (record.status === 'review' && review.length) return { text: review[0].short ?? review[0].message, extra: review.length - 1 + (missing.length ? 1 : 0) }
  return { text: '—', extra: 0 }
}
