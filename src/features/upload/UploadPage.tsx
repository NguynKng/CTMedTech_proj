import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CircleAlert, File as FileIcon, LoaderCircle } from 'lucide-react'
import sampleCsv from '@/data/lab_batch.csv?raw'
import sampleUrl from '@/data/lab_batch.csv?url'
import { FileDropzone } from '@/features/upload/components/FileDropzone'
import { Button } from '@/components/ui/Button'
import { useBatch } from '@/app/providers/BatchProvider'
import { formatFileSize } from '@/lib/format'
import { processLabCsv } from '@/lib/lab-processing'
import { PATHS } from '@/app/router/paths'
import { usePageTitle } from '@/hooks/usePageTitle'

const sampleFile = () => new File([sampleCsv], 'lab_batch.csv', { type: 'text/csv' })

export function UploadPage() {
  usePageTitle('Nhập tệp kết quả · PhenoAge Report')
  const [file, setFile] = useState<File>(sampleFile)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const changeFile = useRef<HTMLInputElement>(null)
  const { setBatch } = useBatch()
  const navigate = useNavigate()

  function selectFile(next: File) { setFile(next); setError('') }

  async function importFile() {
    setBusy(true)
    setError('')
    try {
      // Yield a frame so large imports give immediate visual feedback.
      await new Promise(resolve => window.setTimeout(resolve, 80))
      const importId = crypto.randomUUID()
      const records = processLabCsv(await file.text()).map(record => ({
        ...record,
        id: `${record.id}~${importId}`,
      }))
      setBatch({ fileName: file.name, source: 'upload', importedAt: new Date(), records })
      navigate(PATHS.home)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Không thể đọc tệp. Vui lòng thử lại.')
    } finally { setBusy(false) }
  }

  return (
    <main id="main-content" tabIndex={-1} className="upload-page page-enter">
      <Link to={PATHS.home} className="mb-7 inline-flex min-h-9 items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={16} aria-hidden="true" />Quay lại danh sách</Link>
      <h1 className="mb-4 text-center text-[1.65rem] leading-tight font-semibold tracking-[-0.9px] sm:text-[2rem]">Nhập tệp kết quả xét nghiệm</h1>
      <p className="mb-6 text-base leading-relaxed text-muted">Chọn tệp CSV từ phòng xét nghiệm. Hệ thống sẽ kiểm tra từng hồ sơ và cho biết hồ sơ nào sẵn sàng in báo cáo.</p>
      <FileDropzone onFile={selectFile} onError={setError} disabled={busy} />
      <div className="my-5 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3"><FileIcon size={23} className="shrink-0 text-[#8a8a8a]" strokeWidth={1.6} aria-hidden="true" /><span className="truncate text-base">{file.name}<span className="whitespace-nowrap"> · {formatFileSize(file.size)}</span></span></div>
        <button disabled={busy} className="text-link min-h-9 shrink-0 text-sm text-muted" onClick={() => changeFile.current?.click()}>Đổi tệp</button>
        <input ref={changeFile} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Đổi tệp CSV" onChange={event => {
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
      <p className="mt-4 text-center text-sm leading-relaxed text-muted">Chỉ hỗ trợ .csv. Dữ liệu được xử lý trên máy, không gửi đi đâu.</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-sm text-muted">
        <a href={sampleUrl} download="lab_batch.csv" className="text-link">Tải tệp CSV mẫu</a>
        <span aria-hidden="true" className="text-line">·</span>
        <button className="text-link" disabled={busy} onClick={() => selectFile(sampleFile())}>Dùng tệp mẫu</button>
      </div>
    </main>
  )
}
