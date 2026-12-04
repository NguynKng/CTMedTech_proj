import type { StatusFilter } from '@/types/lab'

export interface RecordQuery { status: StatusFilter; q: string; page: number; size: number }

export function clampPage(page: number, total: number, size: number): number {
  return Math.min(Math.max(1, page), Math.max(1, Math.ceil(total / size)))
}

export function parseRecordQuery(params: URLSearchParams, total = Infinity): RecordQuery {
  const status = params.get('status') || 'all'
  const rawSize = params.get('size') || '10'
  const rawPage = params.get('page') || '1'
  const page = /^\d+$/.test(rawPage) && Number.isSafeInteger(Number(rawPage)) ? Math.max(1, Number(rawPage)) : 1
  const validSize = ['10', '25', '50'].includes(rawSize) ? Number(rawSize) : 10
  return { status: ['all', 'ready', 'missing', 'review'].includes(status) ? status as StatusFilter : 'all', q: params.get('q') || '', page: clampPage(page, total, validSize), size: validSize }
}

export function serializeRecordQuery(query: RecordQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.status !== 'all') params.set('status', query.status)
  if (query.q) params.set('q', query.q)
  if (query.page !== 1) params.set('page', String(query.page))
  if (query.size !== 10) params.set('size', String(query.size))
  return params
}

export function pageRange(page: number, totalPages: number): (number | '…')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1)
  if (page <= 4) return [1, 2, 3, 4, 5, '…', totalPages]
  if (page >= totalPages - 3) return [1, '…', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  return [1, '…', page - 1, page, page + 1, '…', totalPages]
}
