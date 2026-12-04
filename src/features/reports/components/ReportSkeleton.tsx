export function SheetSkeleton() {
  return <div className="report-sheet report-placeholder" aria-hidden="true"><div className="skeleton-block skeleton-title" /><div className="skeleton-ages"><div className="skeleton-block" /><div className="skeleton-block" /></div><div className="skeleton-block skeleton-bar" />{Array.from({ length: 9 }, (_, i) => <div key={i} className="skeleton-block skeleton-row" />)}</div>
}

export function ReportSkeleton() {
  return <main id="main-content" tabIndex={-1} className="report-page" aria-busy="true" aria-label="Đang tải báo cáo"><div className="report-actions no-print"><div className="report-actions-inner"><div className="skeleton-block skeleton-button" /><span role="status" className="sr-only">Đang tải báo cáo…</span><div className="skeleton-block skeleton-button" /></div></div><SheetSkeleton /></main>
}
