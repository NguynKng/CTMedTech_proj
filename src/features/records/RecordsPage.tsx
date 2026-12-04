import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Upload } from 'lucide-react'
import { useBatch } from '@/app/providers/BatchProvider'
import { SummaryCards } from '@/features/records/components/SummaryCards'
import { RecordFilters } from '@/features/records/components/RecordFilters'
import { RecordTable } from '@/features/records/components/RecordTable'
import { RecordDetails } from '@/features/records/components/RecordDetails'
import { formatImportTime } from '@/lib/format'
import type { LabRecord, StatusFilter } from '@/types/lab'
import { PATHS } from '@/app/router/paths'
import { usePageTitle } from '@/hooks/usePageTitle'

export function RecordsPage() {
  usePageTitle('Danh sách hồ sơ · PhenoAge Report')
  const { batch } = useBatch()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<LabRecord | null>(null)
  const counts = useMemo(() => {
    const counts = { ready: 0, missing: 0, review: 0 }
    batch.records.forEach(record => counts[record.status]++)
    return counts
  }, [batch])
  const filtered = useMemo(() => batch.records.filter(record =>
    (filter === 'all' || record.status === filter) && record.clientCode.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')),
  ), [batch, filter, search])

  return <main id="main-content" tabIndex={-1} className="records-page page-enter">
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="mb-2 text-[1.65rem] leading-tight font-semibold tracking-[-0.8px] sm:text-[1.875rem]">Danh sách hồ sơ</h1>
        <p className="text-sm leading-relaxed text-muted">
          {batch.source === 'sample' && <><span className="sample-label">Dữ liệu mẫu</span><span className="mx-2" aria-hidden="true">·</span></>}
          {batch.fileName} · {batch.records.length} hồ sơ{batch.importedAt && ` · nhập lúc ${formatImportTime(batch.importedAt)}`}
        </p></div>
      <Link to={PATHS.upload} className="button button-secondary gap-2"><Upload size={16} aria-hidden="true" />Nhập tệp kết quả</Link>
    </div>
    <SummaryCards counts={counts} onSelect={setFilter} />
    <RecordFilters filter={filter} onFilter={setFilter} search={search} onSearch={setSearch} total={batch.records.length} counts={counts} onPrint={() => navigate(PATHS.print)} />
    <RecordTable records={filtered} onDetails={setSelected} />
    <p className="mt-3 text-sm text-muted sm:hidden">Vuốt ngang bảng để xem trạng thái và mở báo cáo.</p>
    <p className="mt-4 text-sm text-muted" role="status" aria-live="polite">Hiển thị {filtered.length} / {batch.records.length} hồ sơ</p>
    {selected && <RecordDetails record={selected} onClose={() => setSelected(null)} />}
  </main>
}
