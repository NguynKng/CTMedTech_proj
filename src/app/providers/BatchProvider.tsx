import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import type { ImportedBatch } from '@/types/lab'
import { createSampleBatch } from '@/lib/sample-batch'

interface BatchContextValue {
  batch: ImportedBatch
  setBatch: (batch: ImportedBatch) => void
  selectedRecordIds: string[]
  setSelectedRecordIds: (ids: string[]) => void
  printSelection: string[]
  setPrintSelection: (ids: string[]) => void
}

const BatchContext = createContext<BatchContextValue | null>(null)

export function BatchProvider({ children }: { children: ReactNode }) {
  // Uploaded records stay in memory; a fresh session shows the fictional sample.
  const [batch, updateBatch] = useState<ImportedBatch>(createSampleBatch)
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([])
  const [printSelection, setPrintSelection] = useState<string[]>([])
  function setBatch(next: ImportedBatch) {
    updateBatch(next)
    setSelectedRecordIds([])
    setPrintSelection([])
  }
  return <BatchContext.Provider value={{ batch, setBatch, selectedRecordIds, setSelectedRecordIds, printSelection, setPrintSelection }}>{children}</BatchContext.Provider>
}

export function useBatch() {
  const context = useContext(BatchContext)
  if (!context) throw new Error('useBatch must be used inside BatchProvider')
  return context
}
