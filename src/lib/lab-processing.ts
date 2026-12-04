import Papa from 'papaparse'
import { BIOMARKERS, CSV_COLUMNS } from './biomarkers'
import { formatNumber, localDateKey } from './format'
import { calculateAge, calculatePhenoAge, parseDateOnly } from './phenoage'
import type { BiomarkerKey, LabRecord, NormalizedBiomarkers, RawLabRow, RecordIssue } from '@/types/lab'

const UNIT_FACTORS: Partial<Record<BiomarkerKey, Record<string, number>>> = {
  albumin: { 'g/l': 1, 'g/dl': 10 },
  creatinine: { 'umol/l': 1, 'mg/dl': 88.42 },
  glucose: { 'mmol/l': 1, 'mg/dl': 1 / 18.016 },
  crp: { 'mg/l': 1, 'mg/dl': 10 },
}

export function normalizeUnit(value: string): string {
  return value.trim().toLowerCase().replace(/[µμ]/g, 'u')
}

export function parseNumericValue(value: string): number | null {
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())) return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

export function getDoctorFlagDetails(values: Partial<NormalizedBiomarkers>): { key: BiomarkerKey; message: string }[] {
  const flags: { key: BiomarkerKey; message: string }[] = []
  if (values.albumin !== undefined && values.albumin < 35) flags.push({ key: 'albumin', message: 'Albumin thấp, nên trao đổi với bác sĩ.' })
  if (values.glucose !== undefined && values.glucose >= 7) flags.push({ key: 'glucose', message: 'Đường huyết cao, nên trao đổi với bác sĩ điều trị.' })
  if (values.crp !== undefined && values.crp > 5) flags.push({ key: 'crp', message: 'Chỉ số viêm tăng, nên đo lại sau 2–4 tuần.' })
  if (values.rdw_pct !== undefined && values.rdw_pct >= 14.5) flags.push({ key: 'rdw_pct', message: 'Bác sĩ nên xem lại công thức máu.' })
  return flags
}

export function getDoctorFlags(values: Partial<NormalizedBiomarkers>): string[] {
  return getDoctorFlagDetails(values).map(detail => detail.message)
}

export function parseLabCsv(text: string): RawLabRow[] {
  if (!text.trim()) throw new Error('Tệp CSV trống. Vui lòng chọn tệp có dữ liệu xét nghiệm.')
  const parsed = Papa.parse<RawLabRow>(text.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    delimitersToGuess: [',', ';', '\t'],
    transformHeader: header => header.trim(),
    transform: value => value.trim(),
  })
  const fields = parsed.meta.fields ?? []
  const missing = CSV_COLUMNS.filter(column => !fields.includes(column))
  if (missing.length) throw new Error(`Tệp CSV thiếu cột: ${missing.join(', ')}.`)
  if (parsed.meta.renamedHeaders && Object.keys(parsed.meta.renamedHeaders).length) {
    throw new Error('Tệp CSV có tên cột trùng nhau. Vui lòng kiểm tra hàng tiêu đề.')
  }
  if (parsed.errors.length) {
    const error = parsed.errors[0]
    throw new Error(`Cấu trúc CSV không hợp lệ${error.row !== undefined ? ` tại bản ghi ${error.row + 1}` : ''}. Kiểm tra dấu phân cách và số cột.`)
  }
  if (!parsed.data.length) throw new Error('Tệp CSV chỉ có tiêu đề, chưa có hồ sơ nào.')
  return parsed.data
}

export function classifyRows(rows: RawLabRow[], today = localDateKey()): LabRecord[] {
  const duplicateCounts = new Map<string, number>()
  const duplicateKey = (row: RawLabRow) => `${row.client_code}\u0000${row.sample_date}`
  rows.forEach(row => duplicateCounts.set(duplicateKey(row), (duplicateCounts.get(duplicateKey(row)) ?? 0) + 1))

  return rows.map((raw, index) => {
    const issues: RecordIssue[] = []
    const values: Partial<NormalizedBiomarkers> = {}
    const addIssue = (kind: RecordIssue['kind'], field: string, message: string, short = message) => issues.push({ kind, field, message, short })

    if (!raw.client_code) addIssue('missing', 'client_code', 'Thiếu mã khách.', 'mã khách')
    const birth = parseDateOnly(raw.dob)
    const sample = parseDateOnly(raw.sample_date)
    const current = parseDateOnly(today)
    if (!raw.dob) addIssue('missing', 'dob', 'Thiếu ngày sinh.', 'ngày sinh')
    else if (birth === null) addIssue('review', 'dob', 'Ngày sinh không hợp lệ (cần YYYY-MM-DD).')
    if (!raw.sample_date) addIssue('missing', 'sample_date', 'Thiếu ngày lấy mẫu.', 'ngày lấy mẫu')
    else if (sample === null) addIssue('review', 'sample_date', 'Ngày lấy mẫu không hợp lệ (cần YYYY-MM-DD).')
    if (birth !== null && sample !== null && sample < birth) addIssue('review', 'sample_date', 'Ngày lấy mẫu trước ngày sinh.')
    if (sample !== null && current !== null && sample > current) addIssue('review', 'sample_date', 'Ngày lấy mẫu sau ngày hiện tại.')
    if (birth !== null && current !== null && birth > current) addIssue('review', 'dob', 'Ngày sinh sau ngày hiện tại.')
    if (raw.client_code && raw.sample_date && (duplicateCounts.get(duplicateKey(raw)) ?? 0) > 1) {
      addIssue('review', 'client_code', 'Trùng mã khách và ngày lấy mẫu trong tệp; cần xác minh các bản ghi trước khi tạo báo cáo.', 'Trùng mã khách và ngày lấy mẫu')
    }

    for (const marker of BIOMARKERS) {
      const source = raw[marker.key] ?? ''
      let value = parseNumericValue(source)
      if (!source) addIssue('missing', marker.key, `Thiếu ${marker.label}.`, marker.label)
      else if (value === null) {
        addIssue('review', marker.key, `${marker.label} = “${source}” không phải số đo chính xác; cần xác minh với phòng xét nghiệm.`, `${marker.label} “${source}” không phải số đo chính xác`)
      }
      if (marker.unitColumn) {
        const rawUnit = raw[marker.unitColumn] ?? ''
        const factor = UNIT_FACTORS[marker.key]?.[normalizeUnit(rawUnit)]
        if (!rawUnit) { addIssue('missing', marker.unitColumn, `Thiếu đơn vị ${marker.label}.`, `đơn vị ${marker.label}`); value = null }
        else if (factor === undefined) {
          addIssue('review', marker.unitColumn, `Đơn vị ${marker.label} “${rawUnit}” không được hỗ trợ.`, `Đơn vị ${marker.label} “${rawUnit}” không hỗ trợ`)
          value = null
        } else if (value !== null) value *= factor
      }
      if (value !== null) {
        values[marker.key] = value
        // Tiny tolerance protects exact conversion boundaries from float noise.
        if (value < marker.min - 1e-10 || value > marker.max + 1e-10) {
          addIssue('review', marker.key, `${marker.label} = ${formatNumber(value)} ${marker.unit} nằm ngoài miền hợp lý (${formatNumber(marker.min)}–${formatNumber(marker.max)} ${marker.unit}).`, `${marker.label} ${formatNumber(value)} ${marker.unit} ngoài miền ${formatNumber(marker.min)}–${formatNumber(marker.max)}`)
        }
      }
    }

    let status: LabRecord['status'] = issues.some(issue => issue.kind === 'review') ? 'review' : issues.length ? 'missing' : 'ready'
    let result: LabRecord['result'] = null
    if (status === 'ready') {
      try { result = calculatePhenoAge(values as NormalizedBiomarkers, calculateAge(raw.dob, raw.sample_date)) }
      catch { addIssue('review', 'calculation', 'Không thể tính tuổi sinh học; cần kiểm tra lại dữ liệu.'); status = 'review' }
    }
    return {
      id: `${raw.client_code || 'record'}~${raw.sample_date || 'no-date'}~${index + 1}`,
      rowNumber: index + 1, clientCode: raw.client_code, fullName: raw.full_name,
      dateOfBirth: raw.dob, sampleDate: raw.sample_date, raw, values, status, issues,
      flags: getDoctorFlags(values), result,
    }
  })
}

export function processLabCsv(text: string, today?: string): LabRecord[] {
  return classifyRows(parseLabCsv(text), today)
}
