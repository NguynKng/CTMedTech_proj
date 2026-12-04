import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import type { ImportedBatch } from '../types/lab'

interface BatchContextValue {
  batch: ImportedBatch | null
  setBatch: (batch: ImportedBatch) => void
}

const BatchContext = createContext<BatchContextValue | null>(null)

export function BatchProvider({ children }: { children: ReactNode }) {
  // Keep uploaded records in memory only; refreshing clears the batch.
  const [batch, setBatch] = useState<ImportedBatch | null>(null)
  return <BatchContext.Provider value={{ batch, setBatch }}>{children}</BatchContext.Provider>
}

export function useBatch() {
  const context = useContext(BatchContext)
  if (!context) throw new Error('useBatch must be used inside BatchProvider')
  return context
}
