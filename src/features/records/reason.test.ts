import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { classifyRows, parseLabCsv, processLabCsv } from '@/lib/lab-processing'
import { reasonSummary } from './reason'

const csv = readFileSync(new URL('../../data/lab_batch.csv', import.meta.url), 'utf8')
const records = processLabCsv(csv, '2026-12-04')

describe('reasonSummary', () => {
  it('explains both conflicting BGT-002 records', () => {
    for (const record of records.filter(record => record.clientCode === 'BGT-002')) {
      expect(reasonSummary(record)).toEqual({ text: 'Trùng mã khách và ngày lấy mẫu', extra: record.issues.filter(issue => issue.kind === 'review').length - 1 })
    }
  })
  it.each([
    ['BGT-005', 'CRP “<0.2” không phải số đo chính xác'],
    ['BGT-006', 'Thiếu: RDW'],
    ['BGT-007', 'Glucose (đường huyết) 52 mmol/L ngoài miền 2–30'],
  ])('summarizes %s', (code, text) => {
    expect(reasonSummary(records.find(record => record.clientCode === code)!)).toEqual({ text, extra: 0 })
  })
  it('joins all missing items and counts missing items as one additional reason for review', () => {
    const base = parseLabCsv(csv)[0]
    const missing = classifyRows([{ ...base, crp: '', rdw_pct: '' }], '2026-12-04')[0]
    expect(reasonSummary(missing)).toEqual({ text: 'Thiếu: CRP, RDW', extra: 0 })
    const review = classifyRows([{ ...base, crp: '', rdw_pct: '', glucose: '52' }], '2026-12-04')[0]
    expect(reasonSummary(review)).toEqual({ text: 'Glucose (đường huyết) 52 mmol/L ngoài miền 2–30', extra: 1 })
  })
  it('falls back to existing messages and leaves ready rows empty', () => {
    const record = records.find(record => record.clientCode === 'BGT-005')!
    expect(reasonSummary({ ...record, issues: record.issues.map(({ short: _short, ...issue }) => issue) }).text).toBe(record.issues[0].message)
    expect(reasonSummary(records[0])).toEqual({ text: '—', extra: 0 })
  })
})
