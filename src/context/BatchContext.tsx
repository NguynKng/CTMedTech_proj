import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import type { ImportedBatch } from '../types/lab'
import { createSampleBatch } from '../lib/sample-batch'

interface BatchContextValue {
  batch: ImportedBatch
  setBatch: (batch: ImportedBatch) => void
}

const BatchContext = createContext<BatchContextValue | null>(null)

export function BatchProvider({ children }: { children: ReactNode }) {
  // Uploaded records stay in memory; a fresh session shows the fictional sample.
  const [batch, setBatch] = useState<ImportedBatch>(createSampleBatch)
  return <BatchContext.Provider value={{ batch, setBatch }}>{children}</BatchContext.Provider>
}

export function useBatch() {
  const context = useContext(BatchContext)
  if (!context) throw new Error('useBatch must be used inside BatchProvider')
  return context
}
