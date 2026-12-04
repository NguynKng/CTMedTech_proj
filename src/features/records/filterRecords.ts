import type { LabRecord } from '@/types/lab'
import type { RecordQuery } from './pagination'

export function filterRecords(records: LabRecord[], query: Pick<RecordQuery, 'status' | 'q'>): LabRecord[] {
  const search = query.q.trim().toLocaleLowerCase('vi')
  return records.filter(record => (query.status === 'all' || record.status === query.status) && record.clientCode.toLocaleLowerCase('vi').includes(search))
}
