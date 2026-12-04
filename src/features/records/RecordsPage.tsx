import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Upload } from 'lucide-react'
import { useBatch } from '@/app/providers/BatchProvider'
import { SummaryCards } from './components/SummaryCards'
import { RecordFilters } from './components/RecordFilters'
import { RecordTable } from './components/RecordTable'
import { RecordDetails } from './components/RecordDetails'
import { Pagination } from './components/Pagination'
import { PrintBatchModal } from './components/PrintBatchModal'
import { parseRecordQuery } from './pagination'
import { useRecordQuery } from './useRecordQuery'
import { MAX_PRINT_BATCH } from '@/features/reports/print'
import { formatCount, formatImportTime } from '@/lib/format'
import type { LabRecord } from '@/types/lab'
import { PATHS } from '@/app/router/paths'
import { usePageTitle } from '@/hooks/usePageTitle'

export function RecordsPage() {
  usePageTitle('Danh sách hồ sơ · PhenoAge Report')
  const { batch, selectedRecordIds, setSelectedRecordIds, setPrintSelection } = useBatch()
  const navigate = useNavigate()
  const location = useLocation()
  const rawQuery = parseRecordQuery(new URLSearchParams(location.search))
  const [search, setSearch] = useState(rawQuery.q)
  useEffect(() => setSearch(rawQuery.q), [rawQuery.q])
  const deferredSearch = useDeferredValue(search)
  const [selected, setSelected] = useState<LabRecord | null>(null)
  const [printOpen, setPrintOpen] = useState(false)
  const tableRef = useRef<HTMLDivElement>(null)
  const readyRecords = useMemo(() => batch.records.filter(record => record.status === 'ready'), [batch])
  const counts = useMemo(() => {
    const counts = { ready: 0, missing: 0, review: 0 }
    batch.records.forEach(record => counts[record.status]++)
    return counts
  }, [batch])
  const filtered = useMemo(() => batch.records.filter(record =>
    (rawQuery.status === 'all' || record.status === rawQuery.status) && record.clientCode.toLocaleLowerCase('vi').includes(deferredSearch.trim().toLocaleLowerCase('vi')),
  ), [batch, rawQuery.status, deferredSearch])
  // Do not repeat the expensive filter synchronously while typing. Clamp the
  // page once the deferred result actually belongs to the current URL query.
  const query = useRecordQuery(deferredSearch === rawQuery.q ? filtered.length : undefined)
  const pageRecords = filtered.slice((query.page - 1) * query.size, query.page * query.size)
  const from = location.pathname + location.search
  const returnState = { from, fromIndex: window.history.state?.idx }
  function openPrint(part?: number, selection: string[] = []) {
    setPrintSelection(selection)
    navigate(part ? `${PATHS.print}?part=${part}` : PATHS.print, { state: returnState })
  }
  function changePage(page: number) {
    query.update({ page })
    if (tableRef.current && tableRef.current.getBoundingClientRect().top < 56) tableRef.current.scrollIntoView({ block: 'start' })
  }

  return <main id="main-content" tabIndex={-1} className="records-page page-enter">
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="mb-2 text-[1.65rem] leading-tight font-semibold tracking-[-0.8px] sm:text-[1.875rem]">Danh sách hồ sơ</h1>
        <p className="text-sm leading-relaxed text-muted">
          {batch.source === 'sample' && <><span className="sample-label">Dữ liệu mẫu</span><span className="mx-2" aria-hidden="true">·</span></>}
          {batch.fileName} · {formatCount(batch.records.length)} hồ sơ{batch.importedAt && ` · nhập lúc ${formatImportTime(batch.importedAt)}`}
        </p></div>
      <Link to={PATHS.upload} state={returnState} className="button button-secondary gap-2"><Upload size={16} aria-hidden="true" />Nhập tệp kết quả</Link>
    </div>
    <SummaryCards counts={counts} filter={query.status} onSelect={status => query.update({ status })} />
    <RecordFilters filter={query.status} onFilter={status => query.update({ status })} search={search} onSearch={q => { setSearch(q); query.update({ q }, true) }} total={batch.records.length} counts={counts}
      onPrint={() => readyRecords.length > MAX_PRINT_BATCH ? setPrintOpen(true) : openPrint()} selectionCount={selectedRecordIds.length} onClearSelection={() => setSelectedRecordIds([])} onPrintSelection={() => openPrint(undefined, selectedRecordIds)} />
    <RecordTable records={pageRecords} pageSize={query.size} onDetails={setSelected} selectedIds={selectedRecordIds} onSelection={setSelectedRecordIds} onReset={() => { setSearch(''); query.update({ status: 'all', q: '' }) }} tableRef={tableRef}
      footer={<Pagination page={query.page} size={query.size} total={filtered.length} onPage={changePage} onSize={size => query.update({ size })} />} />
    {selected && <RecordDetails record={selected} onClose={() => setSelected(null)} />}
    {printOpen && <PrintBatchModal records={readyRecords} onClose={() => setPrintOpen(false)} onPart={part => openPrint(part)} />}
  </main>
}
