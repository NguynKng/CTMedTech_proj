import { createContext, useCallback, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import type { ImportedBatch } from '@/types/lab'
import { createSampleBatch } from '@/lib/sample-batch'
import { useToast } from '@/components/ui/Toast'

interface BatchContextValue {
  batch: ImportedBatch
  setBatch: (batch: ImportedBatch) => void
  selectedRecordIds: string[]
  setSelectedRecordIds: (ids: string[]) => void
  printSelection: string[]
  setPrintSelection: (ids: string[]) => void
  approvals: Record<string, { approvedAt: Date }>
  approve: (ids: string[]) => void
  unapprove: (id: string) => void
  isApproved: (id: string) => boolean
  lastListUrl: string
  setLastListUrl: (url: string) => void
}

const BatchContext = createContext<BatchContextValue | null>(null)

export function BatchProvider({ children }: { children: ReactNode }) {
  // Uploaded records stay in memory; a fresh session shows the fictional sample.
  const [batch, updateBatch] = useState<ImportedBatch>(createSampleBatch)
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([])
  const [printSelection, setPrintSelection] = useState<string[]>([])
  const [approvals, setApprovals] = useState<Record<string, { approvedAt: Date }>>({})
  const [lastListUrl, setLastListUrl] = useState('/')
  const { dismissToast } = useToast()
  const approve = useCallback((ids: string[]) => {
    const readyIds = new Set(batch.records.filter(record => record.status === 'ready').map(record => record.id))
    const approvedAt = new Date()
    setApprovals(previous => {
      const next = { ...previous }
      ids.forEach(id => { if (readyIds.has(id) && !next[id]) next[id] = { approvedAt } })
      return next
    })
  }, [batch])
  const unapprove = useCallback((id: string) => {
    setApprovals(previous => {
      const next = { ...previous }
      delete next[id]
      return next
    })
  }, [])
  const isApproved = useCallback((id: string) => Boolean(approvals[id]), [approvals])
  function setBatch(next: ImportedBatch) {
    updateBatch(next)
    setSelectedRecordIds([])
    setPrintSelection([])
    setApprovals({})
    dismissToast()
  }
  return <BatchContext.Provider value={{ batch, setBatch, selectedRecordIds, setSelectedRecordIds, printSelection, setPrintSelection, approvals, approve, unapprove, isApproved, lastListUrl, setLastListUrl }}>{children}</BatchContext.Provider>
}

export function useBatch() {
  const context = useContext(BatchContext)
  if (!context) throw new Error('useBatch must be used inside BatchProvider')
  return context
}
