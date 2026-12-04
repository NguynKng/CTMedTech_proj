export const PATHS = {
  home: '/',
  upload: '/upload',
  records: '/records', // Legacy alias; the canonical list is the home page.
  review: '/records/:recordId',
  report: '/reports/:recordId',
  print: '/print',
  notFound: '/404',
} as const

export function reportPath(recordId: string): string {
  return `/reports/${encodeURIComponent(recordId)}`
}

export function reviewPath(recordId: string): string {
  return `/records/${encodeURIComponent(recordId)}`
}
