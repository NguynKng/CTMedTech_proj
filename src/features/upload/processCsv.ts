import { processLabCsv } from '@/lib/lab-processing'
import type { LabRecord } from '@/types/lab'

type WorkerReply = { records: LabRecord[] } | { error: string }

class WorkerUnavailable extends Error {}

/** Validation errors stay errors; only worker infrastructure failures fall back. */
export async function processCsv(csv: string, signal: AbortSignal): Promise<LabRecord[]> {
  signal.throwIfAborted()
  if (typeof Worker === 'undefined') return processLabCsv(csv)
  let worker: Worker | undefined
  try {
    try {
      worker = new Worker(new URL('../../lib/lab-processing.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      signal.throwIfAborted()
      return processLabCsv(csv)
    }
    return await new Promise<LabRecord[]>((resolve, reject) => {
      const abort = () => reject(signal.reason)
      const cleanup = () => signal.removeEventListener('abort', abort)
      signal.addEventListener('abort', abort, { once: true })
      worker!.onmessage = (event: MessageEvent<WorkerReply>) => {
        cleanup()
        if ('error' in event.data) reject(new Error(event.data.error))
        else resolve(event.data.records)
      }
      worker!.onerror = event => {
        event.preventDefault()
        cleanup()
        reject(new WorkerUnavailable())
      }
      worker!.onmessageerror = () => { cleanup(); reject(new WorkerUnavailable()) }
      try { worker!.postMessage(csv) }
      catch { cleanup(); reject(new WorkerUnavailable()) }
    })
  } catch (error) {
    signal.throwIfAborted()
    if (error instanceof WorkerUnavailable) return processLabCsv(csv)
    throw error
  } finally { worker?.terminate() }
}
