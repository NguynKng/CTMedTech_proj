import { describe, expect, it } from 'vitest'
import { clampPage, pageRange, parseRecordQuery, serializeRecordQuery } from './pagination'

describe('record query parsing and clamping', () => {
  it('uses defaults for absent and invalid parameters', () => {
    const defaults = { status: 'all', q: '', page: 1, size: 10 }
    expect(parseRecordQuery(new URLSearchParams())).toEqual(defaults)
    for (const page of ['0', '-1', '2.5', '1e2', 'Infinity', 'abc', '9007199254740992']) {
      expect(parseRecordQuery(new URLSearchParams({ status: 'unknown', page, size: '20' }))).toEqual(defaults)
    }
    for (const size of ['0x19', '2.5e1', '25.0', '100']) expect(parseRecordQuery(new URLSearchParams({ size })).size).toBe(10)
  })
  it('preserves supported statuses, sizes and search text', () => {
    for (const status of ['all', 'ready', 'missing', 'review']) for (const size of [10, 25, 50]) {
      expect(parseRecordQuery(new URLSearchParams({ status, q: 'BGT & 01', page: '3', size: String(size) }), 1000)).toEqual({ status, q: 'BGT & 01', page: 3, size })
    }
  })
  it('clamps to the last page, including empty results', () => {
    expect(parseRecordQuery(new URLSearchParams('page=99&size=25'), 51).page).toBe(3)
    expect(parseRecordQuery(new URLSearchParams('page=2'), 0).page).toBe(1)
    expect(clampPage(3, 20, 10)).toBe(2)
    expect(clampPage(-3, 20, 10)).toBe(1)
  })
  it('omits defaults and round trips encoded search text', () => {
    expect(serializeRecordQuery({ status: 'all', q: '', page: 1, size: 10 }).toString()).toBe('')
    const query = { status: 'ready' as const, q: 'Mã & +', page: 3, size: 25 }
    expect(parseRecordQuery(serializeRecordQuery(query))).toEqual(query)
  })
})

describe('page ranges', () => {
  it('shows small ranges without ellipses', () => {
    expect(pageRange(1, 1)).toEqual([1])
    expect(pageRange(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })
  it('shows at most seven slots at the start, middle and end', () => {
    expect(pageRange(1, 100)).toEqual([1, 2, 3, 4, 5, '…', 100])
    expect(pageRange(5, 100)).toEqual([1, '…', 4, 5, 6, '…', 100])
    expect(pageRange(100, 100)).toEqual([1, '…', 96, 97, 98, 99, 100])
    for (let page = 1; page <= 100; page++) {
      const range = pageRange(page, 100)
      expect(range.length).toBeLessThanOrEqual(7)
      expect(range).toContain(page)
      expect(range[0]).toBe(1)
      expect(range.at(-1)).toBe(100)
    }
  })
})
