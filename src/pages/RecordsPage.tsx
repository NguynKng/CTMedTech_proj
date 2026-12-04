import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useBatch } from '../context/BatchContext'
import { SummaryCards } from '../components/records/SummaryCards'
import { RecordFilters } from '../components/records/RecordFilters'
import { RecordTable } from '../components/records/RecordTable'
import { RecordDetails } from '../components/records/RecordDetails'
import { formatImportTime } from '../lib/format'
import type { LabRecord, StatusFilter } from '../types/lab'

export function RecordsPage() {
  const { batch } = useBatch()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<LabRecord | null>(null)
  const counts = useMemo(() => {
    const counts = { ready: 0, missing: 0, review: 0 }
    batch?.records.forEach(record => counts[record.status]++)
    return counts
  }, [batch])
  const filtered = useMemo(() => batch?.records.filter(record =>
    (filter === 'all' || record.status === filter) && record.clientCode.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')),
  ) ?? [], [batch, filter, search])

  if (!batch) return <Navigate to="/" replace />
  return <main id="main-content" tabIndex={-1} className="records-page page-enter">
    <div className="mb-8 flex flex-wrap items-start justify-between gap-5">
      <div><h1 className="mb-2 text-[2rem] leading-tight font-semibold tracking-[-1.1px] sm:text-[2.5rem]">Danh sách hồ sơ</h1>
        <p className="text-base leading-relaxed text-muted sm:text-lg">Tệp: {batch.fileName} · {batch.records.length} hồ sơ · nhập lúc {formatImportTime(batch.importedAt)}</p></div>
      <Link to="/" className="button button-secondary sm:mt-1">Nhập tệp khác</Link>
    </div>
    <SummaryCards counts={counts} onSelect={setFilter} />
    <RecordFilters filter={filter} onFilter={setFilter} search={search} onSearch={setSearch} total={batch.records.length} counts={counts} onPrint={() => navigate('/print')} />
    <RecordTable records={filtered} onDetails={setSelected} />
    <p className="mt-3 text-sm text-muted sm:hidden">Vuốt ngang bảng để xem trạng thái và mở báo cáo.</p>
    <p className="mt-4 text-sm text-muted" role="status" aria-live="polite">Hiển thị {filtered.length} / {batch.records.length} hồ sơ</p>
    {selected && <RecordDetails record={selected} onClose={() => setSelected(null)} />}
  </main>
}
