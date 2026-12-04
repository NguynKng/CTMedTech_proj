import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'

interface ToastMessage { message: string; action?: { label: string; onClick: () => void } }
interface ToastContextValue {
  showToast: (toast: ToastMessage) => void
  dismissToast: () => void
}
const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const showToast = useCallback((next: ToastMessage) => setToast({ ...next }), [])
  const dismissToast = useCallback(() => setToast(null), [])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(dismissToast, 5000)
    return () => window.clearTimeout(timer)
  }, [toast, dismissToast])
  return <ToastContext.Provider value={{ showToast, dismissToast }}>
    {children}
    <div className="toast-region no-print" role="status" aria-live="polite" aria-atomic="true">
      {toast && <div className="toast"><span>{toast.message}</span>{toast.action && <button onClick={() => { toast.action?.onClick(); dismissToast() }}>{toast.action.label}</button>}</div>}
    </div>
  </ToastContext.Provider>
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
