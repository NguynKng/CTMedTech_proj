import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { Button } from '../ui/Button'

interface FileDropzoneProps {
  onFile: (file: File) => void
  onError: (message: string) => void
  disabled?: boolean
}

export function FileDropzone({ onFile, onError, disabled = false }: FileDropzoneProps) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  function acceptFile(files: FileList | null) {
    if (disabled || !files?.length) return
    if (files.length !== 1) { onError('Vui lòng chọn một tệp CSV mỗi lần nhập.'); return }
    const file = files[0]
    if (!file.name.toLowerCase().endsWith('.csv')) { onError('Định dạng chưa được hỗ trợ. Vui lòng chọn tệp .csv.'); return }
    if (file.size > 10 * 1024 * 1024) { onError('Tệp quá lớn. Vui lòng chọn tệp CSV tối đa 10 MB.'); return }
    onFile(file)
  }
  return (
    <div className={`file-dropzone ${dragging ? 'is-dragging' : ''}`}
      onDragOver={event => { event.preventDefault(); if (!disabled) setDragging(true) }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false) }}
      onDrop={event => { event.preventDefault(); setDragging(false); acceptFile(event.dataTransfer.files) }}>
      <Upload className="mb-5 text-[#929292]" size={58} strokeWidth={1.6} aria-hidden="true" />
      <p className="mb-5 text-center text-xl font-medium sm:text-2xl">Kéo thả tệp CSV vào đây hoặc</p>
      <Button disabled={disabled} className="min-w-40 text-lg" onClick={() => input.current?.click()}>Chọn tệp</Button>
      <input ref={input} className="sr-only" type="file" accept=".csv,text/csv" aria-label="Chọn tệp CSV"
        disabled={disabled} onChange={event => { acceptFile(event.target.files); event.target.value = '' }} />
    </div>
  )
}
