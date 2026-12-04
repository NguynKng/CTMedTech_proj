import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  title: string
  children: ReactNode
  onClose: () => void
  wide?: boolean
}

export function Modal({ title, children, onClose, wide = false }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { dialog?.close(); document.body.style.overflow = previous }
  }, [])

  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={onClose}
      className={`modal ${wide ? 'modal-wide' : ''}`}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="modal-panel">
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-2xl font-medium tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="icon-button -mr-2 -mt-2"><X size={22} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
