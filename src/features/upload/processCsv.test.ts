import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { processCsv } from './processCsv'

const csv = readFileSync(new URL('../../data/lab_batch.csv', import.meta.url), 'utf8')
afterEach(() => vi.unstubAllGlobals())

type WorkerStub = {
  onmessage: ((event: { data: unknown }) => void) | null
  onerror: ((event: { preventDefault: () => void }) => void) | null
  onmessageerror: (() => void) | null
  terminate: ReturnType<typeof vi.fn>
}

function fakeWorker(onPost: (worker: WorkerStub) => void) {
  const created: WorkerStub[] = []
  vi.stubGlobal('Worker', class {
    onmessage: WorkerStub['onmessage'] = null
    onerror: WorkerStub['onerror'] = null
    onmessageerror: WorkerStub['onmessageerror'] = null
    terminate = vi.fn()
    constructor() { created.push(this) }
    postMessage() { onPost(this) }
  })
  return created
}

describe('CSV worker lifecycle', () => {
  it('falls back when workers are unsupported or cannot be constructed', async () => {
    vi.stubGlobal('Worker', undefined)
    expect(await processCsv(csv, new AbortController().signal)).toHaveLength(8)
    vi.stubGlobal('Worker', class { constructor() { throw new Error('Unavailable') } })
    expect(await processCsv(csv, new AbortController().signal)).toHaveLength(8)
  })
  it('surfaces worker validation errors without rerunning valid CSV on the main thread', async () => {
    const created = fakeWorker(worker => queueMicrotask(() => worker.onmessage?.({ data: { error: 'CSV không hợp lệ' } })))
    await expect(processCsv(csv, new AbortController().signal)).rejects.toThrow('CSV không hợp lệ')
    expect(created[0].terminate).toHaveBeenCalledOnce()
  })
  it('falls back after an infrastructure failure and terminates the worker', async () => {
    const created = fakeWorker(worker => queueMicrotask(() => worker.onerror?.({ preventDefault() {} })))
    expect(await processCsv(csv, new AbortController().signal)).toHaveLength(8)
    expect(created[0].terminate).toHaveBeenCalledOnce()
  })
  it('cancels an active worker when the caller leaves', async () => {
    const created = fakeWorker(() => {})
    const controller = new AbortController()
    const result = processCsv(csv, controller.signal)
    controller.abort()
    await expect(result).rejects.toMatchObject({ name: 'AbortError' })
    expect(created[0].terminate).toHaveBeenCalledOnce()
  })
  it('does not start a worker for an already cancelled import', async () => {
    const created = fakeWorker(() => {})
    const controller = new AbortController()
    controller.abort()
    await expect(processCsv(csv, controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
    expect(created).toHaveLength(0)
  })
})
