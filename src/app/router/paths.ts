export const PATHS = {
  home: '/',
  upload: '/upload',
  records: '/records', // Legacy alias; the canonical list is the home page.
  report: '/reports/:recordId',
  print: '/print',
  notFound: '/404',
} as const

export function reportPath(recordId: string): string {
  return `/reports/${encodeURIComponent(recordId)}`
}
