import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleAlert, File as FileIcon, LoaderCircle } from 'lucide-react'
import sampleCsv from '@/data/lab_batch.csv?raw'
import sampleUrl from '@/data/lab_batch.csv?url'
import { FileDropzone } from '@/features/upload/components/FileDropzone'
import { Button } from '@/components/ui/Button'
import { useBatch } from '@/app/providers/BatchProvider'
import { formatCount, formatFileSize } from '@/lib/format'
import { PATHS } from '@/app/router/paths'
import { usePageTitle } from '@/hooks/usePageTitle'
import { BackLink } from '@/components/ui/BackLink'
import { processCsv } from './processCsv'

const sampleFile = () => new File([sampleCsv], 'lab_batch.csv', { type: 'text/csv' })

export function UploadPage() {
  usePageTitle('Nhập tệp kết quả · PhenoAge Report')
  const [file, setFile] = useState<File>(sampleFile)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [rowCount, setRowCount] = useState<number | null>(null)
  const importController = useRef<AbortController | null>(null)
  const changeFile = useRef<HTMLInputElement>(null)
  const { setBatch } = useBatch()
  const navigate = useNavigate()
  useEffect(() => () => importController.current?.abort(), [])

  function selectFile(next: File) { setFile(next); setError('') }

  async function importFile() {
    const controller = new AbortController()
    importController.current?.abort()
    importController.current = controller
    setBusy(true)
    setRowCount(null)
    setError('')
    try {
      const csv = await file.text()
      controller.signal.throwIfAborted()
      setRowCount(Math.max(0, csv.trimEnd().split(/\r?\n/).length - 1))
      const importId = crypto.randomUUID()
      const records = (await processCsv(csv, controller.signal)).map(record => ({
        ...record,
        id: `${record.id}~${importId}`,
      }))
      controller.signal.throwIfAborted()
      setBatch({ fileName: file.name, source: 'upload', importedAt: new Date(), records })
      navigate(PATHS.home, { replace: true })
    } catch (error) {
      if (controller.signal.aborted) return
      setError(error instanceof Error ? error.message : 'Không thể đọc tệp. Vui lòng thử lại.')
    } finally { if (!controller.signal.aborted) setBusy(false) }
  }

  return (
    <main id="main-content" tabIndex={-1} className="upload-page page-enter">
      <BackLink fallback={PATHS.home} text />
      <h1 className="mb-4 text-center text-[1.65rem] leading-tight font-semibold tracking-[-0.9px] sm:text-[2rem]">Nhập tệp kết quả xét nghiệm</h1>
      <p className="mb-6 text-base leading-relaxed text-muted">Chọn tệp CSV từ phòng xét nghiệm. Hệ thống sẽ kiểm tra từng hồ sơ và cho biết hồ sơ nào sẵn sàng in báo cáo.</p>
      <FileDropzone onFile={selectFile} onError={setError} disabled={busy} />
      <div className="my-5 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3"><FileIcon size={23} className="shrink-0 text-[#8a8a8a]" strokeWidth={1.6} aria-hidden="true" /><span className="truncate text-base">{file.name}<span className="whitespace-nowrap"> · {formatFileSize(file.size)}</span></span></div>
        <button disabled={busy} className="text-link min-h-9 shrink-0 text-sm text-muted" onClick={() => changeFile.current?.click()}>Đổi tệp</button>
        <input ref={changeFile} disabled={busy} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Đổi tệp CSV" onChange={event => {
          const next = event.target.files?.[0]
          if (next && !next.name.toLowerCase().endsWith('.csv')) setError('Vui lòng chọn tệp .csv.')
          else if (next && next.size > 10 * 1024 * 1024) setError('Tệp CSV tối đa 10 MB.')
          else if (next) selectFile(next)
          event.target.value = ''
        }} />
      </div>
      {error && <div role="alert" className="error-banner mb-5"><CircleAlert size={21} className="shrink-0" /><p>{error}</p></div>}
      <Button variant="primary" disabled={busy} className="min-h-11 w-full gap-2 text-base" onClick={importFile}>
        {busy && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}{busy ? 'Đang kiểm tra dữ liệu…' : 'Nhập dữ liệu'}
      </Button>
      <p className="import-status" role="status" aria-live="polite">{busy ? rowCount === null ? 'Đang đọc tệp…' : `Đang kiểm tra ${formatCount(rowCount)} dòng…` : '\u00a0'}</p>
      <p className="mt-4 text-center text-sm leading-relaxed text-muted">Chỉ hỗ trợ .csv. Dữ liệu được xử lý trên máy, không gửi đi đâu.</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-sm text-muted">
        <a href={sampleUrl} download="lab_batch.csv" className="text-link">Tải tệp CSV mẫu</a>
        <span aria-hidden="true" className="text-line">·</span>
        <button className="text-link" disabled={busy} onClick={() => selectFile(sampleFile())}>Dùng tệp mẫu</button>
      </div>
    </main>
  )
}
