const numberFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const ageFormatter = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const countFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })

export const formatNumber = (value: number) => numberFormatter.format(value)
export const formatAge = (value: number) => ageFormatter.format(value)
export const formatCount = (value: number) => countFormatter.format(value)

/** One decimal, with ties rounded away from zero (including negative ages/deltas). */
export function round1(value: number): number {
  const scaled = Math.abs(value) * 10
  const rounded = Math.round(scaled + Number.EPSILON * Math.max(1, scaled)) / 10
  return rounded === 0 ? 0 : Math.sign(value) * rounded
}

export function formatDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value || '—'
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export function localDateKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function formatImportTime(value: Date): string {
  const time = value.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  return `${time}, ${formatDate(localDateKey(value))}`
}

export function formatFileSize(bytes: number): string {
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(bytes / 1024)} KB`
}
