import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BIOMARKERS, CSV_COLUMNS } from './biomarkers'
import { classifyRows, getDoctorFlags, parseLabCsv, parseNumericValue, processLabCsv } from './lab-processing'
import type { RawLabRow } from '@/types/lab'

const csv = readFileSync(new URL('../data/lab_batch.csv', import.meta.url), 'utf8')
const today = '2026-12-04'
const base = parseLabCsv(csv)[0]
const one = (changes: RawLabRow = {}) => classifyRows([{ ...base, ...changes }], today)[0]

describe('provided batch', () => {
  it('classifies all 8 rows without hiding conflicting duplicates', () => {
    const records = processLabCsv(csv, today)
    expect(records).toHaveLength(8)
    expect(records.filter(r => r.status === 'ready').map(r => r.clientCode)).toEqual(['BGT-001', 'BGT-003', 'BGT-004'])
    expect(records.filter(r => r.status === 'missing').map(r => r.clientCode)).toEqual(['BGT-006'])
    expect(records.filter(r => r.status === 'review')).toHaveLength(4)
    expect(new Set(records.map(r => r.id)).size).toBe(8)
    for (const record of records.filter(r => r.clientCode === 'BGT-002')) {
      expect(record.result).toBeNull()
      expect(record.issues.some(i => i.message.includes('Trùng'))).toBe(true)
    }
  })
  it('does not turn censored CRP into an exact number', () => {
    const record = processLabCsv(csv, today).find(r => r.clientCode === 'BGT-005')!
    expect(record.status).toBe('review')
    expect(record.values.crp).toBeUndefined()
    expect(record.raw.crp).toBe('<0.2')
    expect(record.result).toBeNull()
  })
  it('identifies missing RDW and out-of-range glucose', () => {
    const records = processLabCsv(csv, today)
    expect(records.find(r => r.clientCode === 'BGT-006')!.issues[0].field).toBe('rdw_pct')
    expect(records.find(r => r.clientCode === 'BGT-007')!.issues[0].message).toContain('52 mmol/L')
  })
  it('converts CRP from mg/dL before calculation', () => {
    expect(processLabCsv(csv, today).find(r => r.clientCode === 'BGT-003')!.values.crp).toBe(4)
  })
})

describe('unit conversion', () => {
  it('normalizes casing, outer whitespace, ASCII u and both micro symbols', () => {
    for (const unit of [' umol/L ', 'µmol/L', 'μmol/L', 'UMOL/l']) {
      expect(one({ creatinine_unit: unit }).status).toBe('ready')
    }
    const record = one({ albumin: '4.4', albumin_unit: ' G/dL ', creatinine: '1', creatinine_unit: 'MG/DL', glucose: '90.08', glucose_unit: 'mg/dL', crp: '.12', crp_unit: 'mg/dL' })
    expect(record.status).toBe('ready')
    expect(record.values.albumin).toBe(44)
    expect(record.values.creatinine).toBe(88.42)
    expect(record.values.glucose).toBeCloseTo(5, 12)
    expect(record.values.crp).toBe(1.2)
  })
  it('blocks unsupported units and missing units', () => {
    expect(one({ glucose_unit: 'g/L' }).status).toBe('review')
    expect(one({ glucose_unit: '' }).status).toBe('missing')
  })
})

describe('row validation', () => {
  it.each(BIOMARKERS.map(b => [b.key, b.label]))('identifies missing %s', (key, label) => {
    const record = one({ [key]: '' })
    expect(record.status).toBe('missing')
    expect(record.issues[0].message).toContain(label)
    expect(record.result).toBeNull()
  })
  it.each(BIOMARKERS)('checks both bounds after normalization for $key', marker => {
    expect(one({ [marker.key]: String(marker.min) }).status).toBe('ready')
    expect(one({ [marker.key]: String(marker.max) }).status).toBe('ready')
    expect(one({ [marker.key]: String(marker.min - 0.01) }).status).toBe('review')
    expect(one({ [marker.key]: String(marker.max + 0.01) }).status).toBe('review')
  })
  it.each(['NaN', 'Infinity', '1.2mg', '<0.2', '>20', '0x10', '1,2'])('rejects ambiguous numeric value %s', value => {
    expect(parseNumericValue(value)).toBeNull()
    expect(one({ crp: value }).status).toBe('review')
  })
  it('gives review priority when missing and invalid data coexist', () => {
    const record = one({ rdw_pct: '', glucose: '52' })
    expect(record.status).toBe('review')
    expect(record.issues).toHaveLength(2)
  })
  it('checks dates, future dates and sample before birth', () => {
    expect(one({ sample_date: '2026-12-05' }).status).toBe('review')
    expect(one({ sample_date: '2026-12-04' }).status).toBe('ready')
    expect(one({ dob: '2026-02-30' }).status).toBe('review')
    expect(one({ dob: '' }).status).toBe('missing')
    expect(one({ sample_date: '' }).status).toBe('missing')
    expect(one({ dob: '2026-11-21' }).status).toBe('review')
  })
  it('allows separate samples for the same client on different dates', () => {
    const records = classifyRows([base, { ...base, sample_date: '2026-11-21' }], today)
    expect(records.every(r => r.status === 'ready')).toBe(true)
  })
  it('flags even identical duplicates rather than silently discarding them', () => {
    expect(classifyRows([base, { ...base }], today).every(r => r.status === 'review')).toBe(true)
  })
})

describe('doctor flags', () => {
  it('honors the precise inclusive and exclusive thresholds', () => {
    expect(getDoctorFlags({ albumin: 35, glucose: 6.99, crp: 5, rdw_pct: 14.49 })).toEqual([])
    expect(getDoctorFlags({ albumin: 34.99, glucose: 7, crp: 5.01, rdw_pct: 14.5 })).toHaveLength(4)
    expect(processLabCsv(csv, today).find(r => r.clientCode === 'BGT-004')!.flags).toHaveLength(3)
  })
})

describe('CSV structure', () => {
  it('supports BOM, CRLF, quoted commas and blank lines', () => {
    const text = '\uFEFF' + CSV_COLUMNS.join(',') + '\r\n' + CSV_COLUMNS.map(k => k === 'full_name' ? '"Khách, mẫu"' : base[k]).join(',') + '\r\n\r\n'
    const records = processLabCsv(text, today)
    expect(records).toHaveLength(1)
    expect(records[0].fullName).toBe('Khách, mẫu')
    expect(records[0].status).toBe('ready')
  })
  it('supports semicolon-separated files with the same schema', () => {
    expect(parseLabCsv(CSV_COLUMNS.join(';') + '\n' + CSV_COLUMNS.map(k => base[k]).join(';'))).toHaveLength(1)
  })
  it('rejects empty files, missing headers, duplicate headers and malformed rows', () => {
    expect(() => parseLabCsv('')).toThrow('trống')
    expect(() => parseLabCsv('client_code\nBGT-001')).toThrow('thiếu cột')
    expect(() => parseLabCsv(CSV_COLUMNS.join(','))).toThrow('chưa có hồ sơ')
    expect(() => parseLabCsv(CSV_COLUMNS.join(',') + '\nBGT-001,invalid')).toThrow('Cấu trúc')
    expect(() => parseLabCsv(CSV_COLUMNS.join(',') + ',crp\n')).toThrow('trùng')
  })
})
