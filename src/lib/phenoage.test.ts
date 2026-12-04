import { describe, expect, it } from 'vitest'
import { calculateAge, calculatePhenoAge, parseDateOnly } from './phenoage'
import type { NormalizedBiomarkers } from '../types/lab'

const bgt001: NormalizedBiomarkers = {
  albumin: 44, creatinine: 70, glucose: 5.2, crp: 1.2,
  lymph_pct: 32, mcv_fl: 90, rdw_pct: 12.8, alp_u_l: 70, wbc_10e3_ul: 5.8,
}

// Independent direct implementation is used only as a test oracle.
function directFormula(v: NormalizedBiomarkers, age: number): number {
  const xb = -19.9067 - .0336 * v.albumin + .0095 * v.creatinine + .1953 * v.glucose
    + .0954 * Math.log(v.crp / 10) - .012 * v.lymph_pct + .0268 * v.mcv_fl
    + .3306 * v.rdw_pct + .00188 * v.alp_u_l + .0554 * v.wbc_10e3_ul + .0804 * age
  const mortality = 1 - Math.exp(-Math.exp(xb) * (Math.exp(120 * .0076927) - 1) / .0076927)
  return 141.50225 + Math.log(-.00553 * Math.log(1 - mortality)) / .090165
}

describe('date and chronological age', () => {
  it('uses exact elapsed days divided by 365.25', () => {
    expect(calculateAge('1968-04-12', '2026-11-20')).toBeCloseTo(58.61, 2)
    expect(calculateAge('2000-01-01', '2001-01-01')).toBe(366 / 365.25)
  })
  it('rejects dates that JavaScript would roll over and invalid formats', () => {
    expect(parseDateOnly('2026-02-30')).toBeNull()
    expect(parseDateOnly('2025-02-29')).toBeNull()
    expect(parseDateOnly('20/11/2026')).toBeNull()
    expect(parseDateOnly('2024-02-29')).not.toBeNull()
    expect(() => calculateAge('2026-01-01', '2025-01-01')).toThrow()
  })
})

describe('PhenoAge exercise formula', () => {
  it('matches BGT-001 checkpoint: 48.4 years', () => {
    const result = calculatePhenoAge(bgt001, calculateAge('1968-04-12', '2026-11-20'))
    expect(result.biologicalAge.toFixed(1)).toBe('48.4')
    expect(result.difference).toBe(result.biologicalAge - result.chronologicalAge)
  })
  it('matches BGT-002 checkpoint after conversions: 70.4 years', () => {
    const v = { ...bgt001, albumin: 4.1 * 10, creatinine: 1.1 * 88.42, glucose: 112 / 18.016,
      crp: 3.5, lymph_pct: 25, mcv_fl: 93, rdw_pct: 13.9, alp_u_l: 88, wbc_10e3_ul: 7.1 }
    const age = calculateAge('1959-09-30', '2026-11-21')
    expect(age).toBeCloseTo(67.14, 2)
    expect(calculatePhenoAge(v, age).biologicalAge.toFixed(1)).toBe('70.4')
  })
  it('matches the unreduced supplied formula over varied inputs', () => {
    for (const age of [30, 50, 70, 90]) {
      for (const crp of [0.1, 1.2, 5, 50]) {
        const v = { ...bgt001, crp }
        expect(calculatePhenoAge(v, age).biologicalAge).toBeCloseTo(directFormula(v, age), 8)
      }
    }
  })
  it('stays finite where direct subtraction loses precision', () => {
    const high = { ...bgt001, albumin: 20, creatinine: 1000, glucose: 30, crp: 300,
      lymph_pct: 1, mcv_fl: 130, rdw_pct: 30, alp_u_l: 1000, wbc_10e3_ul: 50 }
    expect(Number.isFinite(calculatePhenoAge(high, 100).biologicalAge)).toBe(true)
  })
  it('rejects CRP zero and non-finite input', () => {
    expect(() => calculatePhenoAge({ ...bgt001, crp: 0 }, 60)).toThrow()
    expect(() => calculatePhenoAge({ ...bgt001, glucose: NaN }, 60)).toThrow()
  })
})
