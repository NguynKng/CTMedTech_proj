import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { parseRecordQuery, serializeRecordQuery } from './pagination'
import type { RecordQuery } from './pagination'

export function useRecordQuery(total?: number) {
  const [params, setParams] = useSearchParams()
  const query = parseRecordQuery(params, total)
  const canonical = serializeRecordQuery(query).toString()
  useEffect(() => {
    if (params.toString() !== canonical) setParams(canonical, { replace: true, preventScrollReset: true })
  }, [params, canonical, setParams])
  function update(patch: Partial<RecordQuery>, replace = false) {
    const next = { ...query, ...patch }
    if ('status' in patch || 'q' in patch || 'size' in patch) next.page = 1
    // Commit the URL before the next control can be used, so quick successive
    // tab/size/search actions merge with the latest query instead of a stale one.
    setParams(serializeRecordQuery(next), { replace, preventScrollReset: true, flushSync: true })
  }
  return { ...query, update }
}
