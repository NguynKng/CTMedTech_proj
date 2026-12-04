import type { AgeResult, NormalizedBiomarkers } from '../types/lab'

const DAY_MS = 86_400_000

/** Strict date parsing prevents JS from silently turning February 30 into March 2. */
export function parseDateOnly(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const stamp = Date.parse(`${value}T00:00:00Z`)
  if (!Number.isFinite(stamp)) return null
  return new Date(stamp).toISOString().slice(0, 10) === value ? stamp : null
}

export function calculateAge(dob: string, sampleDate: string): number {
  const birth = parseDateOnly(dob)
  const sample = parseDateOnly(sampleDate)
  if (birth === null || sample === null || sample < birth) throw new Error('Ngày sinh hoặc ngày lấy mẫu không hợp lệ.')
  return (sample - birth) / DAY_MS / 365.25
}

/** Exact exercise coefficients; never round inputs or intermediate results. */
export function calculatePhenoAge(values: NormalizedBiomarkers, chronologicalAge: number): AgeResult {
  if (!Number.isFinite(chronologicalAge) || chronologicalAge < 0 || values.crp <= 0 || Object.values(values).some(v => !Number.isFinite(v))) {
    throw new Error('Dữ liệu không hợp lệ để tính tuổi sinh học.')
  }
  const xb = -19.9067 - 0.0336 * values.albumin + 0.0095 * values.creatinine
    + 0.1953 * values.glucose + 0.0954 * Math.log(values.crp / 10)
    - 0.0120 * values.lymph_pct + 0.0268 * values.mcv_fl
    + 0.3306 * values.rdw_pct + 0.00188 * values.alp_u_l
    + 0.0554 * values.wbc_10e3_ul + 0.0804 * chronologicalAge

  // Let H = exp(xb) * (exp(120*k) - 1) / k. Then ln(1-M) = -H.
  // Algebraically identical to the supplied formula, evaluated in log space to
  // avoid catastrophic cancellation when M approaches 0 or 1.
  const logH = xb + Math.log(Math.expm1(120 * 0.0076927)) - Math.log(0.0076927)
  const biologicalAge = 141.50225 + (Math.log(0.00553) + logH) / 0.090165
  if (!Number.isFinite(biologicalAge)) throw new Error('Không thể tính tuổi sinh học từ các giá trị này.')
  return { chronologicalAge, biologicalAge, difference: biologicalAge - chronologicalAge }
}
